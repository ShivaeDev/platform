import { DateTime, Effect, Redacted } from "effect";
import { Digest, Mac } from "effect/crypto";
import * as Hex from "effect/encoding/Hex";

export interface BucketKey {
	readonly id: string;
	readonly region: string;
	readonly secret: Redacted.Redacted<string>;
}

interface Signed {
	readonly body: Uint8Array;
	readonly host: string;
	readonly method: string;
	readonly path: string;
}

function utf8(text: string) {
	return new TextEncoder().encode(text);
}

// AWS Signature Version 4, which every S3-compatible bucket checks.
export const signature = Effect.fnUntraced(function* ({ id, region, secret }: BucketKey) {
	const digest = yield* Digest.Digest;
	const mac = yield* Mac.Mac;
	return Effect.fnUntraced(function* ({ body, host, method, path }: Signed) {
		const time = DateTime.formatIso(yield* DateTime.now).replaceAll(/[:-]|\.\d+/gu, "");
		const hash = yield* digest.digestHex(Digest.sha256, body);
		const names = "host;x-amz-content-sha256;x-amz-date";
		const request = [method, path, "", `host:${host}`, `x-amz-content-sha256:${hash}`, `x-amz-date:${time}`, "", names, hash].join("\n");
		const scope = [time.slice(0, "20260101".length), region, "s3", "aws4_request"];
		const text = ["AWS4-HMAC-SHA256", time, scope.join("/"), yield* digest.digestHex(Digest.sha256, utf8(request))].join("\n");
		let tag: Uint8Array = utf8(`AWS4${Redacted.value(secret)}`);
		for (const part of [...scope, text]) {
			tag = yield* mac.sign(yield* Mac.key(Mac.hmacSha256, tag), utf8(part));
		}
		return {
			authorization: `AWS4-HMAC-SHA256 Credential=${[id, ...scope].join("/")}, SignedHeaders=${names}, Signature=${Hex.encode(tag)}`,
			"x-amz-content-sha256": hash,
			"x-amz-date": time,
		};
	}, Effect.orDie);
});
