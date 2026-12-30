import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { tables } from "@shivaedev/identity/server/better-auth/tables.ts";
import { packageTables } from "@shivaedev/sql/packageTables.ts";

// A schema component, because it runs after the application's own migrations, which make the table of its users.
export function feedbackTable({ options }: RoleTables<string>) {
	return packageTables({
		create: Effect.gen(function* () {
			const sql = (yield* SqlClient.SqlClient).withoutTransforms();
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
		}),
		lastTable: "feedback",
		laterColumn: "done_at",
		name: "feedback",
	});
}
