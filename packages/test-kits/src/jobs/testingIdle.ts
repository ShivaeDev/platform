import { Duration, Effect, Option, Schema } from "effect";
import type { PgBossInspectionService } from "@shivaedev/jobs/server/inspection.ts";
import { type PgBossTestingError, PgBossWaitError } from "#jobs/error.ts";
import { testingInspection } from "#jobs/testingInspection.ts";

export interface TestingBatch {
	readonly jobs: ReadonlyMap<string, number>;
	readonly name: string;
	settled: boolean;
}

export interface TestingWork {
	readonly batches: Set<TestingBatch>;
	readonly queues: Set<string>;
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

// A wait that never settles is a story bug, so its failure names every job that kept a queue from going idle.
function unfinished(inspection: () => PgBossInspectionService, queues: ReadonlySet<string>) {
	return Effect.forEach(
		[...queues].sort((left, right) => left.localeCompare(right)),
		(name) =>
			testingInspection("runUntilIdle", inspection().storedJobs({ name }), name).pipe(
				Effect.map((jobs) =>
					jobs
						.filter(({ state }) => !FINISHED.has(state))
						.map(({ id, output, state }) => {
							const failure = state === "active" ? undefined : failureText(output);
							return `${name} ${id} ${state}${failure === undefined ? "" : ` (${failure})`}`;
						}),
				),
			),
	).pipe(Effect.map((lines) => lines.flat().join(", ") || "no unfinished jobs"));
}

function waitedFor(named: ReadonlySet<string> | undefined) {
	return named === undefined
		? "every registered queue is idle"
		: `${[...named].sort((left, right) => left.localeCompare(right)).join(", ")} are idle`;
}

export function testingIdle(
	inspection: () => PgBossInspectionService,
	work: TestingWork,
	signal: { readonly revision: Effect.Effect<number>; readonly waitForChange: (after: number) => Effect.Effect<number> },
	wake: { readonly fetched: () => number; readonly workers: Effect.Effect<void> },
	named?: ReadonlySet<string>,
): Effect.Effect<void, PgBossTestingError | PgBossWaitError> {
	const queues = named ?? work.queues;
	const busy = Effect.suspend(() => testingInspection("runUntilIdle", inspection().busy([...queues].map((name) => ({ name })))));
	const idle = Effect.gen(function* () {
		let wokenAt: number | undefined;
		while (true) {
			const fetched = wake.fetched();
			const revision = yield* signal.revision;
			// A batch with no settlement since its fetch still holds active jobs, so it is busy without a read.
			const unsettled = [...work.batches].some((batch) => !batch.settled && queues.has(batch.name));
			if (queues.size === 0 || !(unsettled || (yield* busy))) {
				return;
			}
			if (revision - fetched !== wokenAt) {
				wokenAt = revision - fetched;
				yield* wake.workers;
			}
			yield* signal.waitForChange(revision);
		}
	});
	return idle.pipe(
		Effect.timeoutOrElse({
			duration: IDLE_WITHIN,
			orElse: () =>
				Effect.flatMap(unfinished(inspection, queues), (lastSeen) =>
					Effect.fail(
						new PgBossWaitError({
							lastSeen,
							waitingFor: waitedFor(named),
							within: IDLE_WITHIN,
						}),
					),
				),
		}),
	);
}
