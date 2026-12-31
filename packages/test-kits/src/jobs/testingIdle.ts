import { Duration, Effect, Option, Schema } from "effect";
import { deferralOf } from "@shivaedev/jobs/server/deferral.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { StoryTell } from "@shivaedev/test-story/server/StoryTell.ts";
import { withLive } from "@shivaedev/test-story/server/withLive.ts";
import { type FailedJob, JobsCrashed } from "#jobs/Crashed.ts";
import { PgBossWaitError } from "#jobs/PgBossWaitError.ts";

export interface WorkerSignals {
	readonly wakeWorkers: (queues: ReadonlySet<string>) => void;
}

const IDLE_WITHIN = Duration.seconds(20);

const decodeFailure = Schema.decodeUnknownOption(Schema.Struct({ message: Schema.NonEmptyString }));

export function failureText(output: unknown): string | undefined {
	if (typeof output !== "object" || output === null) {
		return undefined;
	}
	return Option.match(decodeFailure(output), { onNone: () => JSON.stringify(output), onSome: ({ message }) => message });
}

type UnfinishedJob = Effect.Success<ReturnType<typeof PgBossInspection.Service.unfinishedJobs>>[number];

function failureOf({ output, state }: UnfinishedJob) {
	return state === "active" ? undefined : failureText(output);
}

// A failure is news once: `reported` holds the attempts that an earlier wait of the same controller has failed with.
const newFailures = Effect.fnUntraced(function* (jobs: readonly UnfinishedJob[], reported: Set<string>) {
	const tell = yield* StoryTell;
	const found: FailedJob[] = [];
	for (const job of jobs) {
		const { id, queue, retryCount, state } = job;
		const attempt = `${id} ${retryCount} ${state}`;
		if (!(state === "failed" || (state === "retry" && deferralOf(job) === undefined)) || reported.has(attempt)) {
			continue;
		}
		reported.add(attempt);
		const failure = failureOf(job) ?? "no failure recorded";
		tell(`a job in ${queue} ${state === "failed" ? "failed for good" : "failed and waits for its retry"}: ${failure}`);
		found.push({ failure, id, queue, state });
	}
	return found;
});

const unfinishedJobs = Effect.fnUntraced(function* (queues: readonly string[]) {
	const inspection = yield* PgBossInspection;
	return yield* inspection.unfinishedJobs(queues.map((name) => ({ name })));
});

const untilIdle = Effect.fnUntraced(function* ({ wakeWorkers }: WorkerSignals, queues: readonly string[], awaited: ReadonlySet<string>) {
	while (true) {
		const jobs = yield* unfinishedJobs(queues);
		const due = new Set(jobs.filter((job) => job.due).map(({ queue }) => queue)).intersection(awaited);
		if (due.size === 0 && !jobs.some(({ queue, state }) => state === "active" && awaited.has(queue))) {
			return jobs;
		}
		// A retry without delay is due at once but notifies no worker, and on a test clock no worker polls.
		wakeWorkers(due);
		yield* withLive(Effect.sleep("20 millis"));
	}
});

const gaveUp = Effect.fnUntraced(function* (queues: readonly string[]) {
	const unfinished = (yield* unfinishedJobs(queues)).map((job) => {
		const failure = failureOf(job);
		return `${job.queue} ${job.id} ${job.state}${failure === undefined ? "" : ` (${failure})`}`;
	});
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
	awaited: readonly string[] = queues,
) {
	const jobs = yield* untilIdle(signals, queues, new Set(awaited)).pipe(
		Effect.timeoutOrElse({ duration: IDLE_WITHIN, orElse: () => gaveUp(awaited) }),
	);
	return yield* newFailures(jobs, reported);
});

export function noneCrashed(jobs: readonly FailedJob[]) {
	return jobs.length === 0 ? Effect.void : Effect.fail(new JobsCrashed({ jobs }));
}
