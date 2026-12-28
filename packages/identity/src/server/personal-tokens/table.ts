import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";
import { tableExists } from "@shivaedev/sql/tableExists.ts";

export const personalTokenTable = {
	apply: Effect.gen(function* () {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		// Without the lock, "if not exists" fails for one of two processes that migrate at the same moment.
		yield* advisoryXactLock("@shivaedev/identity/personal-tokens");
		yield* sql`create table if not exists identity_personal_tokens (
			id text primary key,
			owner text not null,
			name text not null,
			digest text not null unique,
			created_at timestamptz not null,
			used_at timestamptz
		)`;
		yield* sql`create index if not exists identity_personal_tokens_owner on identity_personal_tokens (owner)`;
	}).pipe((create) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql.withTransaction(create))),
	name: "personal tokens",
	pending: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		return (yield* tableExists(sql`identity_personal_tokens`)) ? undefined : "the table identity_personal_tokens is missing";
	}),
};
