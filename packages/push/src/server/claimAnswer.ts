import { type DateTime, Effect, Option, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { answerId } from "#server/answerId.ts";

const Claimed = Schema.Struct({ data: Schema.String, id: Schema.String, owner: Schema.String });

// One statement takes the answer, so two taps racing on the same token cannot both run the app's handler. What stays has an answer for each of
// its changes, and a phone that has not heard of the last one still shows an earlier one, so all of them are taken together.
export const claimAnswer = Effect.fn("Push.claimAnswer")(function* (token: string, now: DateTime.Utc) {
	const sql = yield* SqlClient.SqlClient;
	const at = new Date(now.epochMilliseconds);
	const id = yield* answerId(token);
	const claimed = yield* sql`update push_answers answer set used_at = ${at} from push_answers pressed
		where ${anyone} and pressed.id = ${id} and pressed.used_at is null and pressed.expires_at > ${at} and answer.used_at is null
		and (answer.id = pressed.id or (answer.owner = pressed.owner and answer.kind = pressed.kind and answer.key = pressed.key))
		returning answer.id, answer.owner, answer.data`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Claimed))));
	return Option.fromUndefinedOr(claimed.find((each) => each.id === id));
});
