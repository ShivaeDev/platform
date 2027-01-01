import { DateTime, Effect, Option, Schema } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { digestOf } from "#server/personal-tokens/digestOf.ts";

const TokenOwner = Schema.Struct({ owner: Schema.String });

export const use = Effect.fn("PersonalTokenStore.use")(function* (token: string) {
	const [used] = yield* readSql(TokenOwner)`update identity_personal_tokens set used_at = ${DateTime.toDateUtc(yield* DateTime.now)}
		where ${anyone} and digest = ${yield* digestOf(token)} returning owner`;
	return Option.map(Option.fromUndefinedOr(used), ({ owner }) => owner);
});
