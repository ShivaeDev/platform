import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { userReference } from "@shivaedev/identity/server/better-auth/userReference.ts";

// The first tables of the chalkboard, the page on which visitors draw and write in chalk together. A creature is a visitor's little flying avatar. A
// note is one text or one drawn line, so either `text` or `strokes` is filled. It lies at x and y on a `part`, a named region of the page. `stage`
// says whether it is being drawn, "live" on the page, "wiped" by another visitor (`wiper_id`) or "swept" away by the server because of its age.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const referencesUser = sql`references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade`;
	yield* sql`create table creatures (
		id integer generated always as identity primary key,
		user_id text not null unique ${referencesUser},
		name text not null,
		colour text not null,
		hat text not null
	)`;
	yield* sql`create table notes (
		id integer generated always as identity primary key,
		user_id text not null ${referencesUser},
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
