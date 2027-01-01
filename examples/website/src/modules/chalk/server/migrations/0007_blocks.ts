import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// Browsers read notes (texts and drawn lines) and rubs (strokes of the wiper) in blocks of consecutive ids. When a note is added, they read only its
// block of 25 again, and for a rub only its block of 100. Chalk is removed some time after it was drawn, so the indexes on time find the blocks that
// are young enough to still hold some. `lines` has the strokes of a note that is being drawn, and `done` tells browsers that the visitor has finished
// it.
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
