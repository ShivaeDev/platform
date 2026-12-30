import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { packageTables } from "@shivaedev/sql/packageTables.ts";

export const personalTokenTable = packageTables({
	create: Effect.gen(function* () {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		yield* sql`create table if not exists identity_personal_tokens (
			id text primary key,
			owner text not null,
			name text not null,
			digest text not null unique,
			created_at timestamptz not null,
			used_at timestamptz
		)`;
		yield* sql`create index if not exists identity_personal_tokens_owner on identity_personal_tokens (owner)`;
	}),
	lastTable: "identity_personal_tokens",
	name: "personal tokens",
});
