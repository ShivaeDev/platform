import { Effect, Option } from "effect";
import { send as sendJob } from "#server/adapters/send.ts";
import { transactionDb } from "#server/adapters/transactionDb.ts";
import type { EnqueueOptions } from "#server/enqueueOptions.ts";
import { PgBoss } from "#server/PgBoss.ts";
export const enqueue = Effect.fn("PgBossOperations.enqueue")(function* (name: string, data: object, options?: EnqueueOptions) {
	const { client } = yield* PgBoss;
	const db = yield* transactionDb;
	const sendOptions = db === undefined ? options : { ...options, db };
	const send = sendJob(client, name, data, sendOptions);
	return Option.fromNullishOr(yield* db === undefined ? send : Effect.uninterruptible(send));
});
