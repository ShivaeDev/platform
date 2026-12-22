import { Effect } from "effect";
import { toPgBossError } from "#server/error.ts";
import { deadLetterQueueName, type QueueHealth } from "#server/health.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const queueHealth = Effect.fnUntraced(function* ({ name }: { readonly name: string }) {
	const { client } = yield* PgBoss;
	const [queue, deadLetter] = yield* Effect.tryPromise({
		catch: (error) => toPgBossError("health", error, name),
		try: () => Promise.all([client.getQueue(name), client.getQueue(deadLetterQueueName(name))]),
	});
	const health: QueueHealth = {
		activeCount: queue?.activeCount ?? 0,
		deadLetteredCount: deadLetter?.queuedCount ?? 0,
		failedCount: queue?.failedCount ?? 0,
		name,
		queuedCount: queue?.queuedCount ?? 0,
		readyCount: queue?.readyCount ?? 0,
	};
	return health;
});
