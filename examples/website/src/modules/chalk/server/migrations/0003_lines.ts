import { Effect } from "effect";
import { SqlClient } from "effect/sql";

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
