import { Effect } from "effect";
import { Digest } from "effect/crypto";

// The table keeps a digest, so whoever reads it or its logs cannot act as anybody.
export const digestOf = Effect.fn("PersonalTokens.digestOf")(function* (token: string) {
	return yield* (yield* Digest.Digest).digestHex(Digest.sha256, new TextEncoder().encode(token));
});
