import { Effect, Redacted, Schema } from "effect";
import { Base64 } from "effect/encoding";
import { Jwk, Jwt } from "effect/jose";
import { PageRelease, RELEASE_TYPE } from "@shivaedev/native/feed/PageRelease.ts";
import { signatures } from "@shivaedev/native/feed/verifyRelease.ts";

const Claims = Schema.Struct({ ...PageRelease.fields, aud: Schema.String, channel: Schema.String, iss: Schema.String });

export type ReleaseClaims = typeof Claims.Type;

// A key pair for one story. It signs with the code that the package's own command signs with.
export const releaseKey = Effect.gen(function* () {
	const pair = yield* Jwk.generateKeyPair({ algorithm: "ES256" });
	const key = yield* Jwk.importPrivate(pair.privateKey, "ES256");
	return {
		publicKey: Base64.encode(yield* Jwk.exportSpki(yield* Jwk.importPublic(pair.publicKey, "ES256"))),
		sign: (claims: ReleaseClaims) =>
			Jwt.sign(Claims, claims, key, { typ: RELEASE_TYPE }).pipe(Effect.map(Redacted.value), Effect.provide(signatures), Effect.orDie),
	};
}).pipe(Effect.provide(signatures), Effect.orDie);

export type ReleaseKey = Effect.Success<typeof releaseKey>;

// The same signature under other contents, as somebody between the phone and the host would send it.
export function altered(token: string): string {
	const [head = "", body = "", signature = ""] = token.split(".");
	const claims = { ...JSON.parse(Buffer.from(body, "base64url").toString()), archive: "0".repeat(64) };
	return [head, Buffer.from(JSON.stringify(claims)).toString("base64url"), signature].join(".");
}
