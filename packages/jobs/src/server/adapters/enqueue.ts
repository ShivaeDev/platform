import { Effect, Option } from "effect";
import type { ClientSendOptions } from "#server/adapters/client.ts";
import { transactionDb } from "#server/adapters/transactionDb.ts";
import type { ClientDatabase } from "#server/ClientDatabase.ts";
import { toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { quotedSchema } from "#server/storedRows.ts";

interface SendOptions extends ClientSendOptions {
	readonly refusesWhileWaiting: boolean;
}

export const enqueue = Effect.fn("PgBossOperations.enqueue")(function* (
	name: string,
	data: object,
	{ refusesWhileWaiting, ...options }: SendOptions,
) {
	const { client, schema } = yield* PgBoss;
	const db = yield* transactionDb;
	async function send() {
		if (db === undefined) {
			return client.send(name, data, options);
		}
		const id = await client.send(name, data, { ...options, db });
		if (id !== null || !refusesWhileWaiting || (await holdWaiting(db, schema, name, options.singletonKey))) {
			return id;
		}
		// The job that waited has started meanwhile and may have read the rows from before this transaction.
		return client.send(name, data, { ...options, db });
	}
	const sent = Effect.tryPromise({ catch: (error) => toPgBossError("enqueue", error, name), try: send });
	return Option.fromNullishOr(yield* db === undefined ? sent : Effect.uninterruptible(sent));
});

// The waiting job does the work of the refused one, so it must read what this transaction writes. A worker skips a locked job, and this lock
// lasts until the commit.
async function holdWaiting(db: ClientDatabase, schema: string, name: string, key = "") {
	const { rows } = await db.executeSql(
		`SELECT id FROM ${quotedSchema(schema)}.job WHERE name = $1 AND COALESCE(singleton_key, '') = $2 AND state < 'active' FOR KEY SHARE`,
		[name, key],
	);
	return rows.length > 0;
}
