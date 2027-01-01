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

// How many pieces of a line the janitor has taken, and the sheets of the secret below the flower.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table lines add column swept integer not null default 0`;
	yield* sql`alter table notes drop constraint notes_part, add constraint notes_part check (part in ${sql.literal(`(${SHEETS.map((sheet) => `'${sheet}'`).join(", ")})`)})`;
	yield* sql`alter table rubs drop constraint rubs_part, add constraint rubs_part check (part in ${sql.literal(`(${SHEETS.map((sheet) => `'${sheet}'`).join(", ")})`)})`;
});
