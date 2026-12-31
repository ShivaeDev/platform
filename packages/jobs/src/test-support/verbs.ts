import { Clock, type Context, Duration, Effect, Fiber, Option, Schema } from "effect";
import { TestClock } from "effect/testing";
import type { SendOptions } from "pg-boss";
import { transact } from "@shivaedev/sql/transact.ts";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { retry } from "#server/adapters/retry.ts";
import type { QueueDefinition, ScheduleDefinition } from "#server/definition.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import { PgBossInspection } from "#server/inspection/service.ts";
import type { JobState } from "#server/job.ts";
import {
	answer,
	asks,
	type Engine,
	idOf,
	type NamedQueue,
	type Reads,
	type Registration,
	reader,
	runningIn,
	type StartOptions,
	type StoryPayload,
	startRuntime,
	until,
	wakeWorkers,
} from "#test/engine.ts";
import { lockJobs } from "#test/layer.ts";

export interface Enqueue extends Pick<EnqueueOptions, "startAfter"> {
	readonly as: string;
	readonly underSpan?: string;
}

type Queue = Pick<NamedQueue, "name">;

export function verbs(engine: Engine) {
	const { attempts, clock, gates, jobs, runtimes } = engine;
	function administers<A>(call: (client: Effect.Success<Engine["admin"]>) => Promise<A>) {
		return Effect.flatMap(engine.admin, (client) => Effect.promise(() => call(client)));
	}
	function pgBossTimeIs(millis: number) {
		return Effect.promise(() => clock.setTime(millis));
	}
	const dueTimersFire = Effect.promise(() => clock.tick(0));
	const timePasses = Effect.fnUntraced(function* (duration: Duration.Input) {
		yield* pgBossTimeIs((yield* Clock.currentTimeMillis) + Duration.toMillis(duration));
		yield* TestClock.adjust(duration);
		yield* dueTimersFire;
	});
	return {
		adminSends: (queue: Queue, data: object | null, { as, ...options }: SendOptions & Pick<Enqueue, "as">) =>
			Effect.map(
				administers((client) => client.send(queue.name, data, options)),
				(id) => (id === null ? "nothing" : jobs.set(as, { id, queue: { name: queue.name, schema: Schema.Null } }) && as),
			),
		asks: <A, E>(name: string, call: Effect.Effect<A, E, Reads>) => answer(asks(engine, name, call)),
		claimedByVanishedWorker: Effect.fnUntraced(function* (as: string) {
			const { id, queue } = idOf(engine, as);
			const [claim] = yield* administers((client) => client.fetch(queue.name));
			return claim?.id === id ? undefined : yield* Effect.die(new Error(`${as} was not there to claim`));
		}),
		clientReports: (name: string, message: string) => Effect.sync(() => runningIn(engine, name).client.emit("error", new Error(message))),
		enqueue: Effect.fnUntraced(function* <const TPayload extends StoryPayload>(
			name: string,
			queue: QueueDefinition<string, TPayload>,
			payload: TPayload["Type"],
			{ as, underSpan, ...options }: Enqueue,
		) {
			// Submission order needs distinct timestamps even while the story's clock stands still.
			yield* timePasses(1);
			const sent = Effect.map(queue.enqueue(payload, options), (id) => {
				if (Option.isSome(id)) {
					jobs.set(as, { id: id.value, queue });
				}
				return Option.as(id, as);
			});
			return yield* answer(asks(engine, name, underSpan === undefined ? sent : Effect.withSpan(sent, underSpan)));
		}),
		inBackground: <A, E, R>(work: Effect.Effect<A, E, R>) =>
			Effect.map(Effect.forkScoped(work), (fiber) => ({
				ends: () => Fiber.join(fiber),
				state: () => Effect.sync(() => (fiber.pollUnsafe() === undefined ? "under way" : "done")),
			})),
		inspects: <A, E>(name: string, call: (inspection: Context.Service.Shape<typeof PgBossInspection>) => Effect.Effect<A, E>) =>
			answer(asks(engine, name, PgBossInspection.use(call))),
		inTransaction: transact(),
		locksJobs: () => heldLock(lockJobs),
		monitorPasses: (...queues: readonly string[]) =>
			Effect.forEach(queues, (queue) => administers((client) => client.supervise(queue)), { discard: true }),
		open: gates.open,
		pgBossClockTicks: (duration: Duration.Input) => Effect.promise(() => clock.tick(Duration.toMillis(duration))),
		// Without an output, this is how pg-boss counts a job as abandoned.
		pgBossFails: Effect.fnUntraced(function* (as: string, output?: object) {
			yield* timePasses(1);
			const { id, queue } = idOf(engine, as);
			yield* administers((client) => client.fail(queue.name, id, output));
		}),
		pgBossTimePasses: Effect.fnUntraced(function* (duration: Duration.Input) {
			yield* pgBossTimeIs((yield* Clock.currentTimeMillis) + Duration.toMillis(duration));
			yield* dueTimersFire;
		}),
		release: (active: boolean) =>
			Option.match(engine.release, {
				onNone: () => Effect.die(new Error("Give the story the trait releaseHeld first")),
				onSome: (release) => release.setActive(active),
			}),
		retry: (name: string, as: string) =>
			answer(
				asks(
					engine,
					name,
					Effect.suspend(() => retry(idOf(engine, as).queue, idOf(engine, as).id)),
				),
			),
		runScheduleNow: (name: string, schedule: ScheduleDefinition, as: string) =>
			answer(asks(engine, name, schedule.runNow)).pipe(
				Effect.tap((id) => Effect.sync(() => jobs.set(as, { id: String(id), queue: { name: schedule.name, schema: Schema.Null } }))),
			),
		runtimeTimePasses: (duration: Duration.Input) => TestClock.adjust(duration),
		start: (name: string, registrations: readonly Registration[], options?: StartOptions) => startRuntime(engine, name, registrations, options),
		stop: (name: string) =>
			Effect.suspend(() => {
				const { stop } = runningIn(engine, name);
				runtimes.delete(name);
				return stop;
			}),
		timePasses,
		untilAttempts: ({ name }: Queue, count: number, state: "started" | "ended" = "started") =>
			until(
				`${count} ${name} attempts have ${state}`,
				Effect.sync(() => {
					const seen = attempts.filter(({ ended, queue }) => queue === name && (state === "started" || ended !== undefined));
					return seen.length >= count ? true : undefined;
				}),
			),
		untilDraining: (workers: number) => Effect.repeat(untilTimer("65 seconds"), { times: workers - 1 }),
		untilJob: (as: string, state: JobState) =>
			until(
				`${as} is ${state}`,
				Effect.gen(function* () {
					wakeWorkers(engine);
					const { id, queue } = idOf(engine, as);
					const client = yield* reader(engine);
					const [job] = yield* Effect.promise(() => client.findJobs(queue.name, { id }));
					return job?.state === state ? true : undefined;
				}),
			),
		untilWaiting: gates.reached,
		untilWakeScheduled: (within: Duration.Input) =>
			until(
				"a worker has set a timer to wake",
				Effect.sync(() => (clock.delays.some((delay) => delay > 0 && delay <= Duration.toMillis(within)) ? true : undefined)),
			),
		waitAt: gates.waitAt,
	};
}
