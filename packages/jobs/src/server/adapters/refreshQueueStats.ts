import { Effect } from "effect";
import { toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const refreshQueueStats = Effect.fn("PgBossOperations.refreshQueueStats")(function* (queue?: { readonly name: string }) {
	const { client } = yield* PgBoss;
	yield* Effect.tryPromise({
		catch: (error) => toPgBossError("refreshQueueStats", error, queue?.name),
		try: () => client.supervise(queue?.name),
	});
});
