import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { packageTables } from "@shivaedev/sql/packageTables.ts";

// The host adds this schema component to the migrations of every application whose sign-in has roles, because only there somebody can open the page.
export const appErrorsTable = packageTables({
	create: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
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
	}),
	lastTable: "app_errors",
	name: "app errors",
});
