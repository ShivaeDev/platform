import { DateTime, Effect, Option, Schema } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { digestOf } from "#server/personal-tokens/digestOf.ts";

const UsedToken = Schema.Struct({ id: Schema.String, name: Schema.String, owner: Schema.String });

export const use = Effect.fn("PersonalTokenStore.use")(function* (token: string) {
	const [used] = yield* readSql(UsedToken)`update identity_personal_tokens set used_at = ${DateTime.toDateUtc(yield* DateTime.now)}
		where ${anyone} and digest = ${yield* digestOf(token)} returning id, name, owner`;
	return Option.fromUndefinedOr(used);
});
