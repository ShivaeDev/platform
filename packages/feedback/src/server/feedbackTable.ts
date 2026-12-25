import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { tables } from "@shivaedev/identity/server/better-auth/tables.ts";
import { advisoryXactLock } from "@shivaedev/sql/advisoryXactLock.ts";
import { tableExists } from "@shivaedev/sql/tableExists.ts";

// A schema component, because it runs after the application's own migrations, which make the table of its users.
export function feedbackTable({ options }: RoleTables<string>) {
	return {
		apply: Effect.gen(function* () {
			const sql = (yield* SqlClient.SqlClient).withoutTransforms();
			// Without the lock, "if not exists" fails for one of two processes that migrate at the same moment.
			yield* advisoryXactLock("@shivaedev/feedback");
			yield* sql`create table if not exists feedback (
				id uuid primary key default gen_random_uuid(),
				user_id text not null references ${sql(tables(options).user.table)} (id) on delete cascade,
				from_name text not null,
				from_email text not null,
				path text not null check (char_length(path) <= 500),
				text text not null check (char_length(text) between 1 and 2000),
				sent_at timestamptz not null,
				steps text[] not null default '{}',
				app_version text,
				error_id uuid
			)`;
			yield* sql`alter table feedback add column if not exists done_at timestamptz`;
			yield* sql`create index if not exists feedback_sent_at_idx on feedback (sent_at desc, id)`;
			yield* sql`create index if not exists feedback_user_id_idx on feedback (user_id)`;
		}).pipe((create) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql.withTransaction(create))),
		name: "feedback",
		pending: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			if (!(yield* tableExists(sql`feedback`))) {
				return "the table feedback is missing";
			}
			const columns = yield* sql`select where exists (
				select from pg_attribute where attrelid = to_regclass('feedback') and attname = 'done_at'
			)`;
			return columns.length === 0 ? "the column done_at of feedback is missing" : undefined;
		}),
	};
}
