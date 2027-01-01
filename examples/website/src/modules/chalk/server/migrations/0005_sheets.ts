import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The page was divided into new sheets, the named regions that chalk lies on. Notes from before would appear in the wrong place, so all of them end
// here. "swept" ones, which were removed because of their age, are included, because the page can still replay those.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update notes set stage = 'wiped', ended_at = now() where stage in ('drawing', 'live', 'swept')`;
});
