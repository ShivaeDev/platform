import { type Context, Duration, Effect, Option, Schema } from "effect";
import { deferralOf } from "@shivaedev/jobs/server/deferral.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { StoryTell } from "@shivaedev/test-story/server/StoryTell.ts";
import { type FailedJob, JobsCrashed } from "#jobs/JobsCrashed.ts";
import { PgBossWaitError } from "#jobs/PgBossWaitError.ts";

export interface WorkerSignals {
	readonly changes: Effect.Success<ReturnType<Context.Service.Shape<typeof PgBossInspection>["changes"]>>;
	readonly wakeWorkers: () => void;
}

const IDLE_WITHIN = Duration.seconds(20);
const FINISHED = new Set(["cancelled", "completed"]);

const decodeFailure = Schema.decodeUnknownOption(Schema.Struct({ message: Schema.NonEmptyString }));

export function failureText(output: unknown): string | undefined {
	if (typeof output !== "object" || output === null) {
		return undefined;
	}
	return Option.match(decodeFailure(output), { onNone: () => JSON.stringify(output), onSome: ({ message }) => message });
}

const storedJobs = Effect.fnUntraced(function* (queues: readonly string[]) {
	const inspection = yield* PgBossInspection;
	const stored = yield* Effect.forEach(queues, (queue) =>
		Effect.map(inspection.storedJobs({ name: queue }), (jobs) =>
			jobs.map((job) => ({
				deferred: deferralOf(job) !== undefined,
				failure: job.state === "active" ? undefined : failureText(job.output),
				id: job.id,
				queue,
				retryCount: job.retryCount,
				state: job.state,
			})),
		),
	);
	return stored.flat();
});

// A failure is news once: `reported` holds the attempts that an earlier wait of the same controller has failed with.
const newFailures = Effect.fnUntraced(function* (queues: readonly string[], reported: Set<string>) {
	const tell = yield* StoryTell;
	const found: FailedJob[] = [];
	for (const { deferred, failure = "no failure recorded", id, queue, retryCount, state } of yield* storedJobs(queues)) {
		const attempt = `${id} ${retryCount} ${state}`;
		const failed = state === "failed" || (state === "retry" && !deferred);
		if (!failed || reported.has(attempt)) {
			continue;
		}
		reported.add(attempt);
		tell(`a job in ${queue} ${state === "failed" ? "failed for good" : "failed and waits for its retry"}: ${failure}`);
		found.push({ failure, id, queue, state });
	}
	return found;
});

const idle = Effect.fnUntraced(function* ({ changes, wakeWorkers }: WorkerSignals, queues: readonly string[]) {
	const inspection = yield* PgBossInspection;
	while (true) {
		const revision = yield* changes.revision;
		if (!(yield* inspection.busy(queues.map((name) => ({ name }))))) {
			return;
		}
		// A retry without delay is due at once but notifies no worker, and on a test clock no worker polls.
		wakeWorkers();
		yield* changes.waitForChange(revision);
	}
});

const gaveUp = Effect.fnUntraced(function* (queues: readonly string[]) {
	const unfinished = (yield* storedJobs(queues))
		.filter(({ state }) => !FINISHED.has(state))
		.map(({ failure, id, queue, state }) => `${queue} ${id} ${state}${failure === undefined ? "" : ` (${failure})`}`);
	return yield* new PgBossWaitError({
		lastSeen: unfinished.join(", ") || "no unfinished jobs",
		waitingFor: `${queues.join(", ")} are idle`,
		within: IDLE_WITHIN,
	});
});

export const failuresUntilIdle = Effect.fn("PgBossTesting.failuresUntilIdle")(function* (
	signals: WorkerSignals,
	queues: readonly string[],
	reported: Set<string>,
) {
	const named = queues.toSorted((left, right) => left.localeCompare(right));
	yield* idle(signals, named).pipe(Effect.timeoutOrElse({ duration: IDLE_WITHIN, orElse: () => gaveUp(named) }));
	return yield* newFailures(named, reported);
});

export function noneCrashed(jobs: readonly FailedJob[]) {
	return jobs.length === 0 ? Effect.void : Effect.fail(new JobsCrashed({ jobs }));
}
