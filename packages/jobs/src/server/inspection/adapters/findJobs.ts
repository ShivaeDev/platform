import type { FindJobsOptions } from "pg-boss";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import type { PgBossOperation } from "#server/error.ts";

export function findJobs(operation: PgBossOperation, queue: string, options?: FindJobsOptions) {
	return callPgBoss(operation, queue, (client) => client.findJobs<unknown>(queue, options));
}
