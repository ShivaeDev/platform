import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The running server still reads `gone` while this one starts, so that column stays for now. A half wiped note ends, so that nothing comes back.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table notes add column rubs jsonb not null default '[]'`;
	yield* sql`update notes set stage = 'wiped', ended_at = now() where gone <> '[]' and stage in ('live', 'swept')`;
});
