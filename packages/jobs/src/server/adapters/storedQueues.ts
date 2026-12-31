import { Effect } from "effect";
import type { PgBoss } from "pg-boss";
import { toPgBossError } from "#server/error.ts";

export const storedQueues = Effect.fnUntraced(function* (client: PgBoss, names: string[]) {
	const queues = yield* Effect.tryPromise({ catch: (error) => toPgBossError("register", error), try: () => client.getQueues(names) });
	return new Map(queues.map((queue) => [queue.name, queue]));
});
