import { Clock, Effect } from "effect";
import { SqlClient } from "effect/sql";

// Only the person who began it can finish it. Otherwise somebody could send their own link to another person, whose calendar would
// then be connected to the sender's account.
export const takeSignIn = Effect.fn("Calendar.takeSignIn")(function* (owner: string, state: string) {
	const sql = yield* SqlClient.SqlClient;
	const now = new Date(yield* Clock.currentTimeMillis);
	const taken = yield* sql`delete from calendar_sign_ins where state = ${state} and owner = ${owner} and expires_at > ${now} returning state`;
	return taken.length > 0;
});
