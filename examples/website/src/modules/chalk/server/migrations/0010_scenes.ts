import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { userReference } from "@shivaedev/identity/server/better-auth/userReference.ts";

// The page has other sheets now, and chalk on a sheet that is gone cannot be shown. The server that still runs may not add more of it,
// because one such row keeps its whole block from being read.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`lock table rubs, notes in access exclusive mode`;
	yield* sql`delete from notes`;
	yield* sql`delete from rubs`;
	const isOnPage = sql`check (part in ('ask-words', 'ask-stage', 'bugs-words', 'bugs-stage', 'flower-words', 'flower-stage', 'flower-end'))`;
	yield* sql`alter table notes add constraint notes_part ${isOnPage}`;
	yield* sql`alter table rubs add constraint rubs_part ${isOnPage}`;
	yield* sql`create table flowers (
		id integer generated always as identity primary key,
		user_id text not null unique references ${sql(userReference.table)} (${sql(userReference.column)}) on delete cascade,
		creature_id integer not null references creatures (id) on delete cascade,
		petals jsonb not null,
		planted_at timestamptz not null
	)`;
	yield* sql`create index flowers_by_time on flowers (planted_at)`;
	yield* sql`create index on flowers (creature_id)`;
});
