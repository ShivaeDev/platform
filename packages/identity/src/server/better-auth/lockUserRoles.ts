import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// Role changes and user deletions take one lock, so two of them cannot each see another holder of AssignRoles and both remove it.
export const lockUserRoles = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`select pg_advisory_xact_lock(hashtext('platform.auth.user-roles'))`;
});
