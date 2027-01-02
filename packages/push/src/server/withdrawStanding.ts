import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";

const Withdrawn = Schema.Struct({ id: Schema.String });

export const withdrawStanding = Effect.fn("Push.withdrawStanding")(function* (owner: string, kind: string, key?: string) {
	const sql = yield* SqlClient.SqlClient;
	return yield* sql`update push_standing set withdrawn = true where owner = ${owner} and kind = ${kind} and not withdrawn
		and ${key === undefined ? sql`true` : sql`key = ${key}`} returning id`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Withdrawn))));
});
