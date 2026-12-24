import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export const calendarMigration = Effect.gen(function* () {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	yield* sql`create table calendar_connections (
		owner text primary key,
		refresh_token bytea not null,
		calendar_id text not null,
		access_lost_at timestamptz
	)`;
	yield* sql`create table calendar_sign_ins (
		state text primary key,
		owner text not null,
		return_to text not null,
		expires_at timestamptz not null
	)`;
});
