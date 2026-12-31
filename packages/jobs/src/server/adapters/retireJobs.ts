import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import type { JobRegistration } from "#server/definition.ts";
import { toPgBossError } from "#server/error.ts";
import { deadLetterQueueName } from "#server/health.ts";

export const retireJobs = Effect.fnUntraced(function* (client: PgBossClient, jobs: readonly JobRegistration[], retired: readonly string[]) {
	const active = new Set(jobs.flatMap(({ queue }) => [queue.name, deadLetterQueueName(queue.name)]));
	if (retired.some((name) => active.has(name))) {
		return yield* toPgBossError("register", new TypeError("Retired queues must not be registered or used as dead-letter queues"));
	}
	for (const name of retired) {
		yield* Effect.tryPromise({
			catch: (error) => toPgBossError("register", error, name),
			try: async () => {
				await client.offWork(name);
				await client.deleteQueue(name);
			},
		});
	}
});
