import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export const withoutGuests = Effect.fnUntraced(function* ({ isAnonymous }: { readonly isAnonymous?: string | undefined }, table = "") {
	const sql = yield* SqlClient.SqlClient;
	return isAnonymous === undefined ? sql`true` : sql`${sql.literal(table)}${sql(isAnonymous)} is not true`;
});
