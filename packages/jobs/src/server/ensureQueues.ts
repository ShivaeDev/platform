import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { ensureQueue } from "#server/adapters/ensureQueue.ts";
import type { JobRegistration } from "#server/definition.ts";
import { PgBossQueueOptionsError, toPgBossError } from "#server/error.ts";

export const ensureQueues = Effect.fnUntraced(function* (client: PgBossClient, jobs: readonly JobRegistration[]) {
	if (new Set(jobs.map(({ queue }) => queue.name)).size !== jobs.length) {
		return yield* toPgBossError("register", new TypeError("pg-boss job names must be unique"));
	}
	for (const { queue } of jobs) {
		yield* ensureQueue(client, queue.name, queue.queueOptions).pipe(
			Effect.mapError((error) => (error instanceof PgBossQueueOptionsError ? error : toPgBossError("register", error, queue.name))),
		);
	}
});
