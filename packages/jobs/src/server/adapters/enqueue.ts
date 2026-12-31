import { Effect, Option } from "effect";
import type { Db, SendOptions } from "pg-boss";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import { transactionDb } from "#server/adapters/transactionDb.ts";
import { quotedSchema } from "#server/storedRows.ts";

interface JobOptions extends SendOptions {
	readonly refusesWhileWaiting: boolean;
}

export const enqueue = Effect.fn("PgBossOperations.enqueue")(function* (name: string, data: object, { refusesWhileWaiting, ...options }: JobOptions) {
	const db = yield* transactionDb;
	if (db === undefined) {
		return Option.fromNullishOr(yield* callPgBoss("enqueue", name, (client) => client.send(name, data, options)));
	}
	const sent = yield* callPgBoss("enqueue", name, async (client, schema) => {
		const id = await client.send(name, data, { ...options, db });
		if (id !== null || !refusesWhileWaiting || (await holdWaiting(db, schema, name, options.singletonKey))) {
			return id;
		}
		// The job that waited has started meanwhile and may have read the rows from before this transaction.
		return client.send(name, data, { ...options, db });
	}).pipe(Effect.uninterruptible);
	return Option.fromNullishOr(sent);
});

// The waiting job does the work of the refused one, so it must read what this transaction writes. A worker skips a locked job, and this lock
// lasts until the commit.
async function holdWaiting(db: Db, schema: string, name: string, key = "") {
	const { rows } = await db.executeSql(
		`SELECT id FROM ${quotedSchema(schema)}.job WHERE name = $1 AND COALESCE(singleton_key, '') = $2 AND state < 'active' FOR KEY SHARE`,
		[name, key],
	);
	return rows.length > 0;
}
