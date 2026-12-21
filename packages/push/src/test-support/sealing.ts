import { Effect } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import { seal, sealedPlaintext, sealWith, unseal } from "#server/seal.ts";
import { SEAL_VECTOR } from "#test/sealVector.ts";
import type { SealedMessage } from "#wire.ts";

export const sealing = storyKit({
	create: () => Effect.fromResult(Base64.decode(SEAL_VECTOR.nonce)).pipe(Effect.map((nonce) => ({ nonce }))),
	name: "sealing with a device key",
	stages: [],
	verbs: (engine, story) => ({
		open: (key: string, sealed: string) =>
			unseal(key, sealed).pipe(
				Effect.catchTag("UnreadableSeal", () => Effect.succeed("does not open")),
				Effect.provide(pushCrypto),
			),
		seal: (key: string, message: SealedMessage) => {
			story.tell("the server seals the message with a fresh nonce");
			return seal(key, sealedPlaintext(message)).pipe(Effect.provide(pushCrypto));
		},
		sealFixedExample: () => {
			story.tell("the server seals the fixed example with its key and nonce");
			return sealWith(SEAL_VECTOR.key, engine.nonce, sealedPlaintext(SEAL_VECTOR.message)).pipe(Effect.provide(pushCrypto));
		},
	}),
});
