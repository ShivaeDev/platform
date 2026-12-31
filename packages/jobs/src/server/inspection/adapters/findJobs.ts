import { Effect } from "effect";
import type { FindJobsOptions } from "pg-boss";
import { type PgBossOperation, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const findJobs = Effect.fnUntraced(function* (operation: PgBossOperation, queue: string, options?: FindJobsOptions) {
	const { client } = yield* PgBoss;
	return yield* Effect.tryPromise({
		catch: (error) => toPgBossError(operation, error, queue),
		try: () => client.findJobs(queue, options),
	});
});
