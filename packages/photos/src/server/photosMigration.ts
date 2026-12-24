import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import type { RoleTables } from "@shivaedev/identity/server/better-auth/define.ts";
import { tables } from "@shivaedev/identity/server/better-auth/tables.ts";

// A numbered migration of the app, so that a later one can point the app's own tables at it.
export const photosMigration = Effect.fn("Photos.photosMigration")(function* ({ options }: RoleTables<string>) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	yield* sql`create table photos (
			id uuid primary key default gen_random_uuid(),
			owner_id text not null references ${sql(tables(options).user.table)} (id) on delete cascade,
			bytes bytea not null,
			width integer not null,
			height integer not null,
			kept boolean not null,
			created_at timestamptz not null
		)`;
	yield* sql`create index photos_owner_id_idx on photos (owner_id)`;
});
