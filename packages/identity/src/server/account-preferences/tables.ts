import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { packageTables } from "@shivaedev/sql/packageTables.ts";

export const accountPreferenceTables = packageTables({
	create: Effect.gen(function* () {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		yield* sql`create table if not exists identity_account_preferences (
			id text primary key,
			locale text not null,
			timezone text not null,
			units text not null
		)`;
		yield* sql`create table if not exists identity_past_zones (
			account text not null,
			until timestamptz not null,
			zone text not null,
			primary key (account, until)
		)`;
	}),
	lastTable: "identity_past_zones",
	name: "account preferences",
});
