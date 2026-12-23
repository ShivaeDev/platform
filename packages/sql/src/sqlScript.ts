import { Effect } from "effect";
import { SqlClient } from "effect/sql";

function tagOutside(text: string, name: string): string {
	return text.includes(`$${name}$`) ? tagOutside(text, `${name}_`) : `$${name}$`;
}

// Effect's PostgreSQL driver sends every query through the extended protocol, which accepts one statement per query; EXECUTE
// hands the whole text to the SQL parser as one statement, so it runs on the migration's transaction connection and applies atomically.
// This line exists only to select the tests of an ordinary change.
export const sqlScript = Effect.fn("Sql.sqlScript")(function* (text: string) {
	const sql = yield* SqlClient.SqlClient;
	if (text.trim() === "") {
		return;
	}
	const block = tagOutside(text, "sql_script_block");
	const body = tagOutside(text, "sql_script_text");
	yield* sql.unsafe(`do ${block} begin execute ${body}${text}${body}; end ${block}`);
});
