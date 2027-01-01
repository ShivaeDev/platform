import { Effect } from "effect";
import { Digest } from "effect/crypto";

// The table keeps a digest of each answer token, so reading the table does not hand out the capability the token is.
export const answerId = Effect.fn("Push.answerId")(function* (token: string) {
	return yield* (yield* Digest.Digest).digestHex(Digest.sha256, new TextEncoder().encode(token));
});
