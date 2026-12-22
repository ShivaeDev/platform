import { Effect } from "effect";
import type { JobsHealth } from "#server/health.ts";
import { queueHealth } from "#server/inspection/adapters/queueHealth.ts";

export const health = Effect.fn("PgBossInspection.health")(function* (queues: readonly { readonly name: string }[]) {
	const jobs = yield* Effect.forEach(queues, queueHealth, { concurrency: "unbounded" });
	const report: JobsHealth = {
		activeTotal: jobs.reduce((sum, job) => sum + job.activeCount, 0),
		deadLetteredTotal: jobs.reduce((sum, job) => sum + job.deadLetteredCount, 0),
		failedTotal: jobs.reduce((sum, job) => sum + job.failedCount, 0),
		jobs,
		queuedTotal: jobs.reduce((sum, job) => sum + job.queuedCount, 0),
		readyTotal: jobs.reduce((sum, job) => sum + job.readyCount, 0),
	};
	return report;
});
