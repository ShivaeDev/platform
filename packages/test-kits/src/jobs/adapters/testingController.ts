import { Context, Duration, Effect, Exit, Layer, type Schema, Scope } from "effect";
import { TestClock as PgBossTestClock } from "pg-boss";
import type { JobReadOptions, PgBossClientFactory } from "@shivaedev/jobs/server/adapters/client.ts";
import { runScheduleNow } from "@shivaedev/jobs/server/adapters/runScheduleNow.ts";
import type { JobPayloadSchema, QueueDefinition, ScheduleDefinition } from "@shivaedev/jobs/server/definition.ts";
import type { EngineClient } from "@shivaedev/jobs/server/engineClient.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { PgBoss } from "@shivaedev/jobs/server/PgBoss.ts";
import { decodeStoredData } from "@shivaedev/jobs/server/storedRows.ts";
import { testingClient } from "#jobs/adapters/testingClient.ts";
import type { PgBossTestingOptions } from "#jobs/testing.ts";
import { failuresUntilIdle, noneCrashed, type WorkerSignals } from "#jobs/testingIdle.ts";

interface RunningClient extends WorkerSignals {
	readonly boss: Context.Service.Shape<typeof PgBoss>;
	readonly inspection: Context.Service.Shape<typeof PgBossInspection>;
	readonly time: PgBossTestClock | undefined;
}

export function testingController({ clock, retryPolicy }: PgBossTestingOptions) {
	const failures = new Set<string>();
	const queues = new Set<string>();
	const reported = new Set<string>();
	const scope = Effect.runSync(Scope.make());
	let built = false;
	let started: RunningClient | undefined;
	const running = Effect.suspend(() =>
		started === undefined ? Effect.die(new Error("Provide the testing clientFactory to a jobs Layer first")) : Effect.succeed(started),
	);
	function failuresUntil(runtime: RunningClient, names: readonly string[]) {
		return Effect.provideService(failuresUntilIdle(runtime, names, reported), PgBossInspection, runtime.inspection);
	}
	const observe = Effect.fnUntraced(function* (client: EngineClient, schema: string, time: PgBossTestClock | undefined) {
		const boss = { client, schema };
		const inspection = Context.get(
			yield* Layer.buildWithScope(Layer.provide(PgBossInspection.layer, Layer.succeed(PgBoss, boss)), scope),
			PgBossInspection,
		);
		started = {
			boss,
			changes: yield* Scope.provide(inspection.changes(), scope),
			inspection,
			time,
			wakeWorkers: () => {
				for (const worker of client.getWipData()) {
					client.notifyWorker(worker.id);
				}
			},
		};
	});
	const clientFactory: PgBossClientFactory = (options) => {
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
	};
	return {
		clientFactory,
		failNextSend: (queue: Pick<QueueDefinition, "name">) => Effect.sync(() => failures.add(queue.name)).pipe(Effect.asVoid),
		jobs: <TName extends string, TPayload extends JobPayloadSchema | typeof Schema.Null>(
			queue: { readonly name: TName; readonly schema: TPayload },
			options?: JobReadOptions,
		) =>
			Effect.gen(function* () {
				const { inspection } = yield* running;
				const stored = yield* inspection.storedJobs(queue, options);
				return yield* Effect.forEach(stored, (job) => Effect.map(decodeStoredData(queue, job.data), (data) => ({ ...job, data })));
			}),
		runUntilIdle: (named?: readonly Pick<QueueDefinition, "name">[]) =>
			Effect.flatMap(running, (runtime) => Effect.flatMap(failuresUntil(runtime, named?.map(({ name }) => name) ?? [...queues]), noneCrashed)),
		schedules: () =>
			Effect.flatMap(running, ({ inspection }) => inspection.schedules()).pipe(
				Effect.map((schedules) => schedules.map(({ name, cron, timezone }) => ({ cron, name, timezone }))),
			),
		timePasses: Effect.fn("PgBossTesting.timePasses")(function* (duration: Duration.Input) {
			const runtime = yield* running;
			const { time } = runtime;
			if (clock === undefined || time === undefined) {
				return yield* Effect.die(new Error("Provide the story's TestClock to makePgBossTesting before passing time"));
			}
			const before = yield* failuresUntil(runtime, [...queues]);
			const next = clock.currentTimeMillisUnsafe() + Duration.toMillis(Duration.fromInputUnsafe(duration));
			yield* Effect.promise(() => time.setTime(next));
			yield* clock.adjust(duration);
			yield* Effect.promise(() => time.tick(0));
			yield* noneCrashed([...before, ...(yield* failuresUntil(runtime, [...queues]))]);
		}),
		trigger: (schedule: Pick<ScheduleDefinition, "name" | "scheduleOptions">) =>
			Effect.flatMap(running, ({ boss }) => Effect.provideService(runScheduleNow(schedule), PgBoss, boss)),
	};
}
