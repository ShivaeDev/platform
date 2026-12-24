import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";
import { tableExists } from "@shivaedev/sql/tableExists.ts";

// The host adds this schema component to the migrations of every application whose sign-in has roles, as it does for app_errors.
export const usageTables = {
	apply: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		yield* advisoryXactLock("@shivaedev/admin/usage");
		// person_id has no foreign key, because an app may name its user table and the type of its ids itself.
		yield* sql`create table if not exists app_usage (
			person_id text not null,
			day date not null,
			kind text not null,
			name text not null,
			amount double precision not null,
			last_at timestamptz not null,
			primary key (day, person_id, kind, name)
		)`;
		yield* sql`create index if not exists app_usage_person_id_idx on app_usage (person_id)`;
		yield* sql`create table if not exists app_usage_days (
			day date not null,
			kind text not null,
			name text not null,
			amount double precision not null,
			people integer not null,
			primary key (day, kind, name)
		)`;
	}).pipe((create) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql.withTransaction(create))),
	name: "app usage",
	pending: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		return (yield* tableExists(sql`app_usage_days`)) ? undefined : "the table app_usage_days is missing";
	}),
};
