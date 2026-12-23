import { Effect, Redacted, Result } from "effect";
import { Mac } from "effect/crypto";
import * as Hex from "effect/encoding/Hex";
import { GitHubWebhookSignatureError } from "#errors.ts";

const signedHeader = /^sha256=(?<tag>[0-9a-f]{64})$/u;

export const verifyWebhook = Effect.fn("GitHub.verifyWebhook")(
	function* (body: Uint8Array, signature: string | undefined, secret: Redacted.Redacted<string>) {
		const hex = signature === undefined ? undefined : signedHeader.exec(signature)?.groups?.tag;
		const tag = hex === undefined ? undefined : Result.getOrUndefined(Hex.decode(hex));
		if (tag === undefined) {
			return yield* new GitHubWebhookSignatureError();
		}
		const mac = yield* Mac.Mac;
		const key = yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode(Redacted.value(secret)));
		if (!(yield* mac.verify(key, tag, body))) {
			return yield* new GitHubWebhookSignatureError();
		}
	},
	Effect.catchTag("CryptoError", () => Effect.fail(new GitHubWebhookSignatureError())),
);
