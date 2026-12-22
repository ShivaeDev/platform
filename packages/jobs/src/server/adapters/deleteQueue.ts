import { Effect } from "effect";
import { PgBossNotFoundError, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const deleteQueue = Effect.fn("PgBossOperations.deleteQueue")(function* ({ name }: { readonly name: string }) {
	const { client } = yield* PgBoss;
	yield* Effect.tryPromise({
		catch: (error) => (error instanceof PgBossNotFoundError ? error : toPgBossError("deleteQueue", error, name)),
		try: async () => {
			if ((await client.getQueue(name)) === null) {
				throw new PgBossNotFoundError({ operation: "deleteQueue", queue: name });
			}
			await client.offWork(name);
			await client.deleteQueue(name);
		},
	});
});
