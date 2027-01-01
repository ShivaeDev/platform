import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// Gives tables and columns the names that the code uses. A wiper path is one stroke of the wiper over a sheet, a named region of the page.
// A piece is what a visitor drew of a line in about half a second, and `swept_pieces` counts those that the janitor, a background job, has removed.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table creatures rename column manner to temperament`;
	yield* sql`alter table notes rename column part to sheet`;
	yield* sql`alter table notes rename column strokes to pieces`;
	yield* sql`alter table lines rename column strokes to pieces`;
	yield* sql`alter table lines rename column swept to swept_pieces`;
	yield* sql`alter table rubs rename to wiper_paths`;
	yield* sql`alter table wiper_paths rename column part to sheet`;
	yield* sql`alter table wiper_paths rename column rubbed_at to saved_at`;
});
