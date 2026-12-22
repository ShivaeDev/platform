import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export const pushMigration = Effect.gen(function* () {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	yield* sql`create table push_devices (
		token text primary key,
		owner text not null,
		platform text not null check (platform in ('ios', 'android')),
		apns text check (apns in ('development', 'production')),
		key text not null,
		check ((platform = 'ios') = (apns is not null))
	)`;
	yield* sql`create index push_devices_owner on push_devices (owner)`;
	yield* sql`create table push_answers (
		id text primary key,
		owner text not null,
		data text not null,
		expires_at timestamptz not null,
		used_at timestamptz
	)`;
	yield* sql`create index push_answers_owner_expiry on push_answers (owner, expires_at)`;
});
