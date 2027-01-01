import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// A rub is one stroke of the wiper, the eraser for chalk. Until now each note, a text or a drawn line, kept the rubs over it in `notes.rubs`. Now a
// rub is a row of its own with the creature (the visitor's avatar) that made it, and each browser works out which chalk lies under it. Its `points`
// are x and y positions on a `part`, a named region of the page, and `size` is the width of the wiper. While a rub grows, the browser sends it again
// under the same `key`, which replaces its row and sets `rubbed_at`. Old rubs are not copied, so partly wiped notes are wiped completely instead of
// reappearing whole, also "swept" ones, which the server removed because of their age. The old column stays for the previous server, which runs
// during this migration.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table rubs (
		id integer generated always as identity primary key,
		creature_id integer not null references creatures (id) on delete cascade,
		key text not null,
		part text not null,
		points jsonb not null,
		size integer not null,
		began_at timestamptz not null,
		rubbed_at timestamptz not null,
		unique (creature_id, key)
	)`;
	yield* sql`create index rubs_by_time on rubs (rubbed_at)`;
	yield* sql`update notes set stage = 'wiped', ended_at = now() where rubs <> '[]' and stage in ('live', 'swept')`;
});
