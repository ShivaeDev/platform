import { Effect } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { toPgBossError } from "#server/error.ts";

export const storedQueues = Effect.fnUntraced(function* (client: PgBossClient, names: string[]) {
	const queues = yield* Effect.tryPromise({ catch: (error) => toPgBossError("register", error), try: () => client.getQueues(names) });
	return new Map(queues.map((queue) => [queue.name, queue]));
});
