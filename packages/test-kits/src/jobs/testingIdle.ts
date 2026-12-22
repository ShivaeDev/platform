import { type Context, Duration, Effect, Option, Schema } from "effect";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { PgBossWaitError } from "#jobs/PgBossWaitError.ts";

export interface FailedJob {
	readonly failure: string;
	readonly id: string;
	readonly queue: string;
}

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
			jobs.map(({ id, output, state }) => ({ failure: state === "active" ? undefined : failureText(output), id, queue, state })),
		),
	);
	return stored.flat();
});

function failedJobs(queues: readonly string[]) {
	return Effect.map(storedJobs(queues), (jobs) => jobs.filter(({ state }) => state === "failed"));
}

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

// A wait that never settles is a story bug, so its failure names every job that kept a queue from going idle.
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

export function untilIdle(signals: WorkerSignals, queues: readonly string[]) {
	return idle(signals, queues).pipe(Effect.timeoutOrElse({ duration: IDLE_WITHIN, orElse: () => gaveUp(queues) }));
}

export const runUntilIdle = Effect.fn("PgBossTesting.runUntilIdle")(function* (signals: WorkerSignals, queues: readonly string[]) {
	const named = queues.toSorted((left, right) => left.localeCompare(right));
	const before = new Set((yield* failedJobs(named)).map(({ id }) => id));
	yield* untilIdle(signals, named);
	return (yield* failedJobs(named))
		.filter(({ id }) => !before.has(id))
		.map(({ failure, id, queue }): FailedJob => ({ failure: failure ?? "no failure recorded", id, queue }));
});
