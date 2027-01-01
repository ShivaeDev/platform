import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// Visitors can now dress their creature, their flying avatar, and choose how it flies (`manner`). They also draw and wipe with several tools, each in
// strength 1, 2 or 3. The defaults are what the page had before: a plain creature, chalk in medium strength and the wiper in its lightest.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table creatures
		add column coat text not null default 'plain',
		add column face text not null default 'smile',
		add column manner text not null default 'calm',
		add column wings text not null default 'round'`;
	yield* sql`alter table notes add column tool text not null default 'chalk', add column strength integer not null default 2`;
	yield* sql`alter table rubs add column tool text not null default 'wiper', add column strength integer not null default 1`;
});
