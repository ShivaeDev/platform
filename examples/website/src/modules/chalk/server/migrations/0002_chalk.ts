import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { userReference } from "@shivaedev/identity/server/better-auth/userReference.ts";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const person = sql`references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade`;
	yield* sql`create table creatures (
		id integer generated always as identity primary key,
		user_id text not null unique ${person},
		name text not null,
		colour text not null,
		hat text not null
	)`;
	yield* sql`create table notes (
		id integer generated always as identity primary key,
		user_id text not null ${person},
		creature_id integer not null references creatures (id) on delete cascade,
		wiper_id integer references creatures (id) on delete set null,
		part text not null,
		x integer not null,
		y integer not null,
		text text,
		strokes jsonb,
		stage text not null,
		created_at timestamptz not null,
		ended_at timestamptz
	)`;
	yield* sql`create index notes_by_stage on notes (stage, ended_at)`;
});
