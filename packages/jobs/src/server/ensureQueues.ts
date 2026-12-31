import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { ensureQueue } from "#server/adapters/ensureQueue.ts";
import { storedQueues } from "#server/adapters/storedQueues.ts";
import type { JobRegistration } from "#server/definition.ts";
import { PgBossQueueOptionsError, toPgBossError } from "#server/error.ts";
import { deadLetterQueueName } from "#server/health.ts";

export const ensureQueues = Effect.fnUntraced(function* (client: PgBossClient, jobs: readonly JobRegistration[]) {
	if (new Set(jobs.map(({ queue }) => queue.name)).size !== jobs.length) {
		return yield* toPgBossError("register", new TypeError("pg-boss job names must be unique"));
	}
	if (jobs.length === 0) {
		return;
	}
	// Nearly every start finds its queues as the last one left them, so one read answers for all of them.
	const names = jobs.flatMap(({ queue }) => [queue.name, deadLetterQueueName(queue.name)]);
	const stored = yield* storedQueues(client, names);
	for (const { queue } of jobs) {
		yield* ensureQueue(client, stored, queue.name, queue.queueOptions).pipe(
			Effect.mapError((error) => (error instanceof PgBossQueueOptionsError ? error : toPgBossError("register", error, queue.name))),
		);
	}
});
