import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table notes add column block integer not null generated always as (id / 25) stored`;
	yield* sql`alter table rubs add column block integer not null generated always as (id / 100) stored`;
	yield* sql`alter table lines add column done boolean not null default false`;
	yield* sql`create index notes_by_block on notes (block)`;
	yield* sql`create index rubs_by_block on rubs (block)`;
	yield* sql`create index notes_by_time on notes (created_at)`;
	yield* sql`create index rubs_by_begin on rubs (began_at)`;
});
