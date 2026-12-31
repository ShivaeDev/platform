import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create index on notes (user_id)`;
	yield* sql`create index on notes (creature_id)`;
});
