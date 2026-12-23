import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";
import { tableExists } from "@shivaedev/sql/tableExists.ts";

// The host adds this schema component to the migrations of every application whose sign-in has roles, because only there somebody can open the page.
export const appErrorsTable = {
	apply: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		// Without the lock, "if not exists" fails for one of two processes that migrate at the same moment.
		yield* advisoryXactLock("@shivaedev/admin/errors");
		yield* sql`create table if not exists app_errors (
			id uuid primary key default gen_random_uuid(),
			kind text not null unique,
			what text not null,
			place text,
			reason text not null,
			request_id text,
			times integer not null,
			first_at timestamptz not null,
			last_at timestamptz not null,
			mailed boolean not null default false
		)`;
	}).pipe((create) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql.withTransaction(create))),
	name: "app errors",
	pending: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		return (yield* tableExists(sql`app_errors`)) ? undefined : "the table app_errors is missing";
	}),
};
