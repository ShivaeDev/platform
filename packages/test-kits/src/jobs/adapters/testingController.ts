import { Context, Duration, Effect, Exit, Layer, type Schema, Scope } from "effect";
import type { TestClock } from "effect/testing";
import type { ConstructorOptions, FindJobsOptions, PgBoss as PgBossDriver } from "pg-boss";
import { TestClock as PgBossTestClock } from "pg-boss";
import { runScheduleNow } from "@shivaedev/jobs/server/adapters/runScheduleNow.ts";
import type { JobPayloadSchema, QueueDefinition, ScheduleDefinition } from "@shivaedev/jobs/server/definition.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { PgBoss } from "@shivaedev/jobs/server/PgBoss.ts";
import { decodeStoredData } from "@shivaedev/jobs/server/storedRows.ts";
import { testingClient } from "#jobs/adapters/testingClient.ts";
import type { FailedJob } from "#jobs/Crashed.ts";
import type { PgBossTestingOptions } from "#jobs/testing.ts";
import { failuresUntilIdle, noneCrashed, type WorkerSignals } from "#jobs/testingIdle.ts";

interface RunningClient extends WorkerSignals {
	readonly boss: Context.Service.Shape<typeof PgBoss>;
	readonly inspection: Context.Service.Shape<typeof PgBossInspection>;
}

type Failures = Effect.Effect<readonly FailedJob[], Effect.Error<ReturnType<typeof failuresUntilIdle>>>;

interface TimedRuntime {
	readonly done: Failures;
	readonly left: Failures;
	readonly time: PgBossTestClock;
}

// The web server and the worker of a story share its clock, so time that passes for one passes for the jobs of both.
const stories = new WeakMap<TestClock.TestClock, { readonly reported: Set<string>; readonly runtimes: Set<TimedRuntime> }>();

function storyOf(clock: TestClock.TestClock) {
	const story = stories.get(clock) ?? { reported: new Set(), runtimes: new Set() };
	stories.set(clock, story);
	return story;
}

// A process also sees the jobs that it only sends, so it tells of those once every worker is done with its own.
const crashesOf = Effect.fnUntraced(function* (runtimes: readonly TimedRuntime[]) {
	const done = yield* Effect.forEach(runtimes, (runtime) => runtime.done);
	return [...done, ...(yield* Effect.forEach(runtimes, (runtime) => runtime.left))].flat();
});

export function testingController({ clock, retryPolicy }: PgBossTestingOptions) {
	const failures = new Set<string>();
	const queues = new Set<string>();
	const reported = clock === undefined ? new Set<string>() : storyOf(clock).reported;
	const scope = Effect.runSync(Scope.make());
	let built = false;
	let started: RunningClient | undefined;
	const running = Effect.suspend(() =>
		started === undefined ? Effect.die(new Error("Provide the testing clientFactory to a jobs Layer first")) : Effect.succeed(started),
	);
	const failuresOf = Effect.fnUntraced(function* (names: readonly string[], awaited: readonly string[] = names) {
		const runtime = yield* running;
		return yield* Effect.provideService(failuresUntilIdle(runtime, names, reported, awaited), PgBossInspection, runtime.inspection);
	});
	function worked() {
		const names = new Set(started?.boss.client.getWipData().map(({ name }) => name));
		return [...queues.intersection(names)];
	}
	const observe = Effect.fnUntraced(function* (client: PgBossDriver, schema: string, time: PgBossTestClock | undefined) {
		const boss = { client, schema };
		const inspection = Context.get(
			yield* Layer.buildWithScope(Layer.provide(PgBossInspection.layer, Layer.succeed(PgBoss, boss)), scope),
			PgBossInspection,
		);
		started = {
			boss,
			inspection,
			wakeWorkers: (due) => {
				for (const { id, name } of client.getWipData()) {
					if (due.has(name)) {
						client.notifyWorker(id);
					}
				}
			},
		};
		if (clock !== undefined && time !== undefined) {
			const { runtimes } = storyOf(clock);
			const runtime = { done: Effect.suspend(() => failuresOf(worked())), left: Effect.suspend(() => failuresOf([...queues], [])), time };
			runtimes.add(runtime);
			yield* Scope.addFinalizer(
				scope,
				Effect.sync(() => runtimes.delete(runtime)),
			);
		}
	});
	function clientFactory(options: ConstructorOptions): PgBossDriver {
		if (built) {
			throw new Error("A testing controller owns one jobs client; create a controller per runtime");
		}
		built = true;
		const time = clock === undefined ? undefined : new PgBossTestClock(clock.currentTimeMillisUnsafe());
		return testingClient(
			{ ...options, ...(time === undefined ? {} : { clock: time }) },
			{
				failures,
				queues,
				retryPolicy,
				started: (client) => Effect.runPromise(observe(client, options.schema ?? "pgboss", time)),
				stopping: () => Effect.runPromise(Scope.close(scope, Exit.void)),
			},
		);
	}
	return {
		clientFactory,
		failNextSend: (queue: Pick<QueueDefinition, "name">) => Effect.sync(() => failures.add(queue.name)).pipe(Effect.asVoid),
		jobs: <TName extends string, TPayload extends JobPayloadSchema | typeof Schema.Null>(
			queue: { readonly name: TName; readonly schema: TPayload },
			options?: FindJobsOptions,
		) =>
			Effect.gen(function* () {
				const { inspection } = yield* running;
				const stored = yield* inspection.storedJobs(queue, options);
				return yield* Effect.forEach(stored, (job) => Effect.map(decodeStoredData(queue, job.data), (data) => ({ ...job, data })));
			}),
		runUntilIdle: (named?: readonly Pick<QueueDefinition, "name">[]) =>
			Effect.suspend(() => Effect.flatMap(failuresOf(named?.map(({ name }) => name) ?? [...queues]), noneCrashed)),
		schedules: () =>
			Effect.flatMap(running, ({ inspection }) => inspection.schedules()).pipe(
				Effect.map((schedules) => schedules.map(({ name, cron, timezone }) => ({ cron, name, timezone }))),
			),
		timePasses: Effect.fn("PgBossTesting.timePasses")(function* (duration: Duration.Input) {
			if (clock === undefined) {
				return yield* Effect.die(new Error("Provide the story's TestClock to makePgBossTesting before passing time"));
			}
			const runtimes = [...storyOf(clock).runtimes];
			const before = yield* crashesOf(runtimes);
			const next = clock.currentTimeMillisUnsafe() + Duration.toMillis(Duration.fromInputUnsafe(duration));
			yield* Effect.forEach(runtimes, ({ time }) => Effect.promise(() => time.setTime(next)));
			yield* clock.adjust(duration);
			yield* Effect.forEach(runtimes, ({ time }) => Effect.promise(() => time.tick(0)));
			const after = yield* crashesOf(runtimes);
			yield* noneCrashed([...before, ...after]);
		}),
		trigger: (schedule: Pick<ScheduleDefinition, "name">) =>
			Effect.flatMap(running, ({ boss }) => Effect.provideService(runScheduleNow(schedule), PgBoss, boss)),
	};
}
