import { Effect } from "effect";
import { Digest } from "effect/crypto";

export const keyFingerprint = Effect.fnUntraced(function* (key: string) {
	const digest = yield* Digest.Digest;
	return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(key));
});
