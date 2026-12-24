import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";
import { tableExists } from "@shivaedev/sql/tableExists.ts";

export const pushTables = {
	apply: Effect.gen(function* () {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		// Without the lock, "if not exists" fails for one of two processes that migrate at the same moment.
		yield* advisoryXactLock("@shivaedev/push");
		yield* sql`create table if not exists push_devices (
			token text primary key,
			owner text not null,
			platform text not null check (platform in ('ios', 'android')),
			apns text check (apns in ('development', 'production')),
			key text not null,
			check ((platform = 'ios') = (apns is not null))
		)`;
		yield* sql`create index if not exists push_devices_owner on push_devices (owner)`;
		yield* sql`create table if not exists push_answers (
			id text primary key,
			owner text not null,
			data text not null,
			expires_at timestamptz not null,
			used_at timestamptz
		)`;
		yield* sql`create index if not exists push_answers_owner_expiry on push_answers (owner, expires_at)`;
	}).pipe((create) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql.withTransaction(create))),
	name: "push",
	pending: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		return (yield* tableExists(sql`push_answers`)) ? undefined : "the table push_answers is missing";
	}),
};
