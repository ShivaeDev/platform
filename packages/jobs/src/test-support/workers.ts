import { Clock, Data, DateTime, Deferred, Effect } from "effect";
import type {
	JobContext,
	JobPayloadSchema,
	JobRegistration,
	QueueDefinition,
	QueueWorker,
	ScheduleDefinition,
	ScheduledWorker,
} from "#server/definition.ts";
import { RetryAt } from "#server/definition.ts";
import type { StoryPayload } from "#test/postgres/databaseEngine.ts";

export class WorkerRejected extends Data.TaggedError("WorkerRejected")<{ readonly message: string }> {}

export type DeferralTime = "now" | "tomorrow" | { readonly afterMillis: number };

export type Attempt =
	| "succeeds"
	| "hangs"
	| { readonly waitsFor: string; readonly afterwards?: Attempt }
	| { readonly fails: string }
	| { readonly failsTyped: string }
	| { readonly failsWith: unknown }
	| { readonly failsWithText: string }
	| { readonly dies: string }
	| { readonly defers: string; readonly until?: DeferralTime }
	| { readonly enqueues: Effect.Effect<unknown, unknown, Services> }
	| { readonly step: string; readonly next: Attempt }
	| { readonly logs: unknown; readonly afterwards?: Attempt };

export interface StartedAttempt {
	readonly at: number;
	readonly deadline: number;
	readonly id: string;
	readonly payload: unknown;
	readonly queue: string;
	readonly retryCount: number;
}

interface Gate {
	readonly entered: Deferred.Deferred<void>;
	readonly opened: Deferred.Deferred<void>;
}

interface Moment {
	readonly at: number;
	readonly id: string;
}

export function workLog() {
	const started: StartedAttempt[] = [];
	const finished: Moment[] = [];
	const interrupted: Moment[] = [];
	const deferrals: { readonly id: string; readonly at: DateTime.Utc }[] = [];
	const gates = new Map<string, Gate>();
	const changed = new Set<() => void>();
	const active = new Map<string, number>();
	const overlaps: string[] = [];
	function gate(name: string): Gate {
		const existing = gates.get(name);
		if (existing !== undefined) {
			return existing;
		}
		const created = { entered: Deferred.makeUnsafe<void>(), opened: Deferred.makeUnsafe<void>() };
		gates.set(name, created);
		return created;
	}
	return {
		active,
		attemptsOf: (queue: string) => started.filter((attempt) => attempt.queue === queue).map((attempt) => attempt.id),
		changed,
		deferrals,
		finished,
		gate,
		gates,
		handled: (queue: string) => started.filter((attempt) => attempt.queue === queue).map((attempt) => attempt.payload),
		interrupted,
		overlaps,
		started,
	};
}

export type WorkLog = ReturnType<typeof workLog>;

export function notifyWork(log: WorkLog) {
	for (const listener of log.changed) {
		listener();
	}
}

export function untilWork<A>(log: WorkLog, read: () => A | undefined): Effect.Effect<A> {
	return Effect.callback<A>((resume) => {
		function check() {
			const value = read();
			if (value !== undefined) {
				log.changed.delete(check);
				resume(Effect.succeed(value));
			}
		}
		log.changed.add(check);
		check();
		return Effect.sync(() => log.changed.delete(check));
	});
}

function deferralTime(until: DeferralTime | undefined) {
	if (until === undefined || until === "now") {
		return Effect.succeed(DateTime.makeUnsafe(0));
	}
	const after = until === "tomorrow" ? 86_400_000 : until.afterMillis;
	return Effect.map(Clock.currentTimeMillis, (now) => DateTime.makeUnsafe(now + after));
}

// Whatever a story's jobs enqueue into comes from the process they run in.
type Services = string;

function logged(attempt: Extract<Attempt, { readonly logs: unknown }>, log: WorkLog, job: JobContext) {
	const line = Effect.logInfo(attempt.logs);
	return attempt.afterwards === undefined ? line : Effect.andThen(line, run(attempt.afterwards, log, job));
}

function run(attempt: Attempt, log: WorkLog, job: JobContext): Effect.Effect<unknown, unknown, Services> {
	if (typeof attempt === "string") {
		return attempt === "succeeds" ? Effect.void : Effect.never;
	}
	if ("waitsFor" in attempt) {
		const gate = log.gate(attempt.waitsFor);
		const waited = Deferred.succeed(gate.entered, undefined).pipe(Effect.andThen(Deferred.await(gate.opened)));
		return attempt.afterwards === undefined ? waited : Effect.andThen(waited, run(attempt.afterwards, log, job));
	}
	if ("fails" in attempt) {
		return Effect.fail(new Error(attempt.fails));
	}
	if ("failsTyped" in attempt) {
		return Effect.fail(new WorkerRejected({ message: attempt.failsTyped }));
	}
	if ("failsWith" in attempt) {
		return Effect.fail(attempt.failsWith);
	}
	if ("failsWithText" in attempt) {
		return Effect.fail(attempt.failsWithText);
	}
	if ("dies" in attempt) {
		return Effect.die(new Error(attempt.dies));
	}
	if ("defers" in attempt) {
		const reason = attempt.defers;
		return Effect.flatMap(deferralTime(attempt.until), (at) =>
			Effect.sync(() => log.deferrals.push({ at, id: job.id })).pipe(Effect.andThen(Effect.fail(new RetryAt({ at, reason })))),
		);
	}
	if ("logs" in attempt) {
		return logged(attempt, log, job);
	}
	if ("step" in attempt) {
		return run(attempt.next, log, job).pipe(Effect.withSpan(attempt.step));
	}
	return attempt.enqueues;
}

function attemptOf(script: readonly Attempt[], index: number): Attempt {
	return script[Math.min(index, script.length - 1)] ?? "succeeds";
}

function count(counts: Map<string, number>, key: string, by: number) {
	const next = (counts.get(key) ?? 0) + by;
	counts.set(key, next);
	return next;
}

function moment(into: Moment[], id: string) {
	return Effect.flatMap(Clock.currentTimeMillis, (at) => Effect.sync(() => into.push({ at, id })));
}

const performed = Effect.fnUntraced(function* (
	log: WorkLog,
	queue: string,
	payload: unknown,
	job: JobContext,
	choose: (index: number) => Attempt,
	perRun = false,
) {
	const at = yield* Clock.currentTimeMillis;
	const index = log.started.filter((attempt) => (perRun ? attempt.queue === queue : attempt.id === job.id)).length;
	if (count(log.active, job.id, 1) > 1) {
		log.overlaps.push(job.id);
	}
	log.started.push({ at, deadline: at + job.expireInSeconds * 1000, id: job.id, payload, queue, retryCount: job.retryCount });
	yield* Effect.sync(() => notifyWork(log)).pipe(
		Effect.andThen(Effect.suspend(() => run(choose(index), log, job))),
		Effect.tap(() => moment(log.finished, job.id)),
		Effect.onInterrupt(() => moment(log.interrupted, job.id)),
		Effect.ensuring(
			Effect.sync(() => {
				count(log.active, job.id, -1);
				notifyWork(log);
			}),
		),
	);
});

export type WorkerOf = (log: WorkLog) => JobRegistration<Services>;

export function worker<const TName extends string, const TPayload extends JobPayloadSchema & { readonly DecodingServices: Services }>(
	queue: QueueDefinition<TName, TPayload>,
	...script: readonly Attempt[]
): WorkerOf {
	return (log) => queue.handle((payload, job) => performed(log, queue.name, payload, job, (index) => attemptOf(script, index)));
}

export function workerBy<const TName extends string, const TPayload extends JobPayloadSchema & { readonly DecodingServices: Services }>(
	queue: QueueDefinition<TName, TPayload>,
	choose: (payload: TPayload["Type"], attempt: number) => Attempt,
): WorkerOf {
	return (log) => queue.handle((payload, job) => performed(log, queue.name, payload, job, (index) => choose(payload, index)));
}

export function scheduled<const TName extends string>(schedule: ScheduleDefinition<TName>, ...script: readonly Attempt[]): WorkerOf {
	return (log) =>
		schedule.run(
			Effect.suspend(() => {
				const job: JobContext = {
					expireInSeconds: 0,
					id: `run ${log.attemptsOf(schedule.name).length + 1} of ${schedule.name}`,
					name: schedule.name,
					retryCount: 0,
					signal: new AbortController().signal,
				};
				return performed(log, schedule.name, null, job, (index) => attemptOf(script, index), true);
			}),
		);
}

type Unworked = QueueWorker<StoryPayload>["queue"] | ScheduledWorker["queue"];

// A queue or schedule by itself is one that the process stores jobs for and leaves to another process to run.
export type Registration = WorkerOf | JobRegistration<Services> | Unworked;

function unworked(queue: Unworked): JobRegistration<Services> {
	return "schema" in queue ? { _tag: "QueueWorker", handler: () => Effect.never, queue } : { _tag: "ScheduledWorker", effect: Effect.never, queue };
}

export function registrations(log: WorkLog, jobs: readonly Registration[]) {
	const listed = jobs.map((job) => {
		if ("queueOptions" in job) {
			return { job: unworked(job), works: false };
		}
		return { job: typeof job === "function" ? job(log) : job, works: true };
	});
	return { all: listed.map(({ job }) => job), working: listed.filter(({ works }) => works).map(({ job }) => job) };
}
