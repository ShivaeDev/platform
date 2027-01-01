import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { userReference } from "@shivaedev/identity/server/better-auth/userReference.ts";

// The page was rebuilt as three scenes, "ask", "bugs" and "flower", and each scene has sheets: "words" is the region with its text, "stage" the one
// with its picture, and "end" the closing text. The column `part` holds the name of the sheet that a note (a text or drawn line) or a rub (a stroke
// of the wiper) lies on. Notes and rubs on the sheets of the old page are deleted. The checks stop the previous version of the server, which still
// runs during this migration, from saving more of them: browsers fetch and decode 25 notes at a time, and a single unknown sheet would make all 25
// unreadable.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`lock table rubs, notes in access exclusive mode`;
	yield* sql`delete from notes`;
	yield* sql`delete from rubs`;
	const checkSheet = sql`check (part in ('ask-words', 'ask-stage', 'bugs-words', 'bugs-stage', 'flower-words', 'flower-stage', 'flower-end'))`;
	yield* sql`alter table notes add constraint notes_part ${checkSheet}`;
	yield* sql`alter table rubs add constraint rubs_part ${checkSheet}`;
	// Each visitor can plant one flower on the page and draws its petals. It is shown with the visitor's creature, a little flying avatar.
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
