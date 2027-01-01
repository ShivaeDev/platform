import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// Lets visitors watch each other draw and wipe. A note is one text or one drawn line. While a line is being drawn, its strokes are saved in `lines`,
// so that the large table `notes` is not updated every time. Existing notes take the colour of their creature, the visitor's avatar. From now on a
// note keeps its colour when the visitor picks another one. `gone` holds the indexes of the letters of a text or the points of a line that were wiped
// away. A text is checked for links and rude words at `checked_at`, everybody sees it from `live_at`, and `wiped_at` is when a visitor last wiped the
// note.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table notes
		add column colour text not null default 'white',
		add column gone jsonb not null default '[]',
		add column checked_at timestamptz,
		add column live_at timestamptz,
		add column wiped_at timestamptz`;
	yield* sql`update notes set colour = creatures.colour from creatures where creatures.id = notes.creature_id`;
	yield* sql`create table lines (
		note_id integer primary key references notes (id) on delete cascade,
		strokes jsonb not null,
		updated_at timestamptz not null
	)`;
	yield* sql`create index lines_by_time on lines (updated_at)`;
});
