import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The wiper now thins chalk out like an eraser: `rubs` holds its strokes over a note, where `gone` listed the letters or points that it had removed.
// The new version ignores `gone` and would show a partly wiped note whole again, so such notes are wiped completely. The column itself stays, because
// the previous version of the server still reads it while this migration runs.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table notes add column rubs jsonb not null default '[]'`;
	yield* sql`update notes set stage = 'wiped', ended_at = now() where gone <> '[]' and stage in ('live', 'swept')`;
});
