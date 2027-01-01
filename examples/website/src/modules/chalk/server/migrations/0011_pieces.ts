import { Effect } from "effect";
import { SqlClient } from "effect/sql";

const SHEETS = [
	"ask-words",
	"ask-stage",
	"bugs-words",
	"bugs-stage",
	"flower-words",
	"flower-stage",
	"flower-end",
	"secret-words",
	"secret-stage",
	"tunnel-words",
	"tunnel-stage",
];

// A line now disappears piece by piece: each piece is removed 15 minutes after that piece was drawn. `swept` counts the pieces that the janitor,
// a background job, has removed. Notes (texts and drawn lines) and rubs (strokes of the wiper) lie on a sheet, a named region of the page, which the
// column `part` holds. The "secret" and "tunnel" sheets are new. They are below the flower section and open once a visitor has drawn a flower.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const sheetList = sql.literal(`(${SHEETS.map((sheet) => `'${sheet}'`).join(", ")})`);
	yield* sql`alter table lines add column swept integer not null default 0`;
	yield* sql`alter table notes drop constraint notes_part, add constraint notes_part check (part in ${sheetList})`;
	yield* sql`alter table rubs drop constraint rubs_part, add constraint rubs_part check (part in ${sheetList})`;
});
