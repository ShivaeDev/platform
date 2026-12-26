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
export const signature = Effect.fnUntraced(function* (key: BucketKey, { body, host, method, path }: Signed) {
	const digest = yield* Digest.Digest;
	const mac = yield* Mac.Mac;
	const time = DateTime.formatIso(yield* DateTime.now).replaceAll(/[:-]|\.\d+/gu, "");
	const hash = yield* digest.digestHex(Digest.sha256, body);
	const headers = { "x-amz-content-sha256": hash, "x-amz-date": time };
	const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
	const request = [method, path, "", `host:${host}`, `x-amz-content-sha256:${hash}`, `x-amz-date:${time}`, "", signedHeaders, hash].join("\n");
	const scope = [time.slice(0, "20260101".length), key.region, "s3", "aws4_request"];
	const text = ["AWS4-HMAC-SHA256", time, scope.join("/"), yield* digest.digestHex(Digest.sha256, utf8(request))].join("\n");
	let tag: Uint8Array = utf8(`AWS4${Redacted.value(key.secret)}`);
	for (const part of [...scope, text]) {
		tag = yield* mac.sign(yield* Mac.key(Mac.hmacSha256, tag), utf8(part));
	}
	const credential = [key.id, ...scope].join("/");
	return { ...headers, authorization: `AWS4-HMAC-SHA256 Credential=${credential}, SignedHeaders=${signedHeaders}, Signature=${Hex.encode(tag)}` };
}, Effect.orDie);
