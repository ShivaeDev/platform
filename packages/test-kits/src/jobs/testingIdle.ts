import { Duration, Effect, Option, Schema } from "effect";
import type { PgBossError } from "@shivaedev/jobs/server/error.ts";
import type { PgBossInspectionService } from "@shivaedev/jobs/server/inspection.ts";
import { PgBossWaitError } from "#jobs/error.ts";

export interface FailedJob {
	readonly failure: string;
	readonly id: string;
	readonly queue: string;
}

export interface TestingRuntime {
	readonly changes: Effect.Success<ReturnType<PgBossInspectionService["changes"]>>;
	readonly inspection: PgBossInspectionService;
	readonly queues: ReadonlySet<string>;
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

function storedJobs({ inspection }: TestingRuntime, queues: readonly string[]) {
	return Effect.forEach(queues, (queue) =>
		Effect.map(inspection.storedJobs({ name: queue }), (jobs) =>
			jobs.map(({ id, output, state }) => ({ failure: state === "active" ? undefined : failureText(output), id, queue, state })),
		),
	).pipe(Effect.map((jobs) => jobs.flat()));
}

function failedJobs(runtime: TestingRuntime, queues: readonly string[]) {
	return Effect.map(storedJobs(runtime, queues), (jobs) => jobs.filter(({ state }) => state === "failed"));
}

const idle = Effect.fnUntraced(function* ({ changes, inspection, wakeWorkers }: TestingRuntime, queues: readonly string[]) {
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

// A wait that never settles is a story bug, so its failure names every job that kept a queue from going idle.
const gaveUp = Effect.fnUntraced(function* (runtime: TestingRuntime, queues: readonly string[]) {
	const unfinished = (yield* storedJobs(runtime, queues))
		.filter(({ state }) => !FINISHED.has(state))
		.map(({ failure, id, queue, state }) => `${queue} ${id} ${state}${failure === undefined ? "" : ` (${failure})`}`);
	return yield* new PgBossWaitError({
		lastSeen: unfinished.join(", ") || "no unfinished jobs",
		waitingFor: `${queues.join(", ")} are idle`,
		within: IDLE_WITHIN,
	});
});

export function untilIdle(runtime: TestingRuntime, queues: readonly string[]): Effect.Effect<void, PgBossError | PgBossWaitError> {
	return idle(runtime, queues).pipe(Effect.timeoutOrElse({ duration: IDLE_WITHIN, orElse: () => gaveUp(runtime, queues) }));
}

// Only jobs that failed during this run are returned, so a story sees what its own action left behind.
export const runUntilIdle = Effect.fn("PgBossTesting.runUntilIdle")(function* (
	runtime: TestingRuntime,
	queues: readonly string[] = [...runtime.queues],
) {
	const named = queues.toSorted((left, right) => left.localeCompare(right));
	const before = new Set((yield* failedJobs(runtime, named)).map(({ id }) => id));
	yield* untilIdle(runtime, named);
	return (yield* failedJobs(runtime, named))
		.filter(({ id }) => !before.has(id))
		.map(({ failure, id, queue }): FailedJob => ({ failure: failure ?? "no failure recorded", id, queue }));
});
