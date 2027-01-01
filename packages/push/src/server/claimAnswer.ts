import { type DateTime, Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { answerId } from "#server/answerId.ts";

const Claimed = Schema.Struct({ data: Schema.String, owner: Schema.String });

// One statement takes the answer, so two taps racing on the same token cannot both run the app's handler.
export const claimAnswer = Effect.fn("Push.claimAnswer")(function* (token: string, now: DateTime.Utc) {
	const sql = yield* SqlClient.SqlClient;
	const at = new Date(now.epochMilliseconds);
	const claimed = yield* sql`update push_answers set used_at = ${at}
		where ${anyone} and id = ${yield* answerId(token)} and used_at is null and expires_at > ${at}
		returning owner, data`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Claimed))));
	return Option.fromUndefinedOr(claimed[0]);
});
