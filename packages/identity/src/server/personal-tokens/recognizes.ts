import { Effect } from "effect";
import { TokenPrefix } from "#server/personal-tokens/Prefix.ts";

export const recognizes = Effect.fn("PersonalTokenStore.recognizes")(function* (token: string) {
	return token.startsWith(yield* TokenPrefix);
});
