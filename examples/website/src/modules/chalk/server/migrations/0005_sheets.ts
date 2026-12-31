import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The page has other sheets now, so what somebody drew on the old ones would lie in the wrong place.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`update notes set stage = 'wiped', ended_at = now() where stage in ('drawing', 'live', 'swept')`;
});
