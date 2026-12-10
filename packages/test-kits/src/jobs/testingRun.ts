import { Effect } from "effect";
import type { PgBossInspectionService } from "@shivaedev/jobs/server/inspection.ts";
import type { PgBossTestingError, PgBossWaitError } from "#jobs/error.ts";
import { failureText, type TestingWork } from "#jobs/testingIdle.ts";
import { testingInspection } from "#jobs/testingInspection.ts";

export interface FailedJob {
	readonly failure: string;
	readonly id: string;
	readonly queue: string;
}

function failedJobs(inspection: () => PgBossInspectionService, queues: ReadonlySet<string>) {
	return Effect.forEach(
		[...queues].sort((left, right) => left.localeCompare(right)),
		(name) =>
			testingInspection("runUntilIdle", inspection().storedJobs({ name }), name).pipe(
				Effect.map((jobs) =>
					jobs
						.filter(({ state }) => state === "failed")
						.map(({ id, output }): FailedJob => ({ failure: failureText(output) ?? "no failure recorded", id, queue: name })),
				),
			),
	).pipe(Effect.map((jobs) => jobs.flat()));
}

// Only jobs that failed during this run are returned, so a story sees what its own action left behind.
export const testingRunUntilIdle = Effect.fn("PgBossTesting.testingRunUntilIdle")(function* (
	inspection: () => PgBossInspectionService,
	work: TestingWork,
	idle: Effect.Effect<void, PgBossTestingError | PgBossWaitError>,
	named?: ReadonlySet<string>,
) {
	const queues = named ?? work.queues;
	const before = new Set((yield* failedJobs(inspection, queues)).map(({ id }) => id));
	yield* idle;
	return (yield* failedJobs(inspection, queues)).filter(({ id }) => !before.has(id));
});
