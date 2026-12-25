import { Effect, Option } from "effect";
import type { ClientSendOptions } from "#server/adapters/client.ts";
import { transactionDb } from "#server/adapters/transactionDb.ts";
import { toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const enqueue = Effect.fn("PgBossOperations.enqueue")(function* (name: string, data: object, options?: ClientSendOptions) {
	const { client } = yield* PgBoss;
	const db = yield* transactionDb;
	const send = Effect.tryPromise({
		catch: (error) => toPgBossError("enqueue", error, name),
		try: () => client.send(name, data, db === undefined ? options : { ...options, db }),
	});
	return Option.fromNullishOr(yield* db === undefined ? send : Effect.uninterruptible(send));
});
