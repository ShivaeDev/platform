import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// A note belongs to a visitor (`user_id`) and to the creature that is their avatar. Deleting either one deletes its notes, and PostgreSQL finds them
// through these indexes instead of reading the whole table.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create index on notes (user_id)`;
	yield* sql`create index on notes (creature_id)`;
});
