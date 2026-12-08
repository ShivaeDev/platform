import { Clock, Effect, Redacted, Schema } from "effect";
import { KeyFormat, Signature } from "effect/crypto";
import { Jwt } from "effect/jose";
import { GitHubAppError } from "#errors.ts";

export interface AppCredentials {
	readonly appId: number;
	readonly privateKey: Redacted.Redacted<string>;
}

const AppClaims = Schema.Struct({ exp: Schema.Number, iat: Schema.Number, iss: Schema.String });

// GitHub issues App keys as PKCS#1 PEM, which Jwk.importPkcs8 does not read; a key converted to PKCS#8 signs the same way.
const signingKey = Effect.fnUntraced(function* (privateKey: Redacted.Redacted<string>) {
	const pem = Redacted.value(privateKey);
	const key = yield* KeyFormat.decodePrivate(KeyFormat.pem(KeyFormat.pkcs1), Signature.rsaPkcs1v15Sha256, pem).pipe(
		Effect.catch(() => KeyFormat.decodePrivate(KeyFormat.pem(KeyFormat.pkcs8), Signature.rsaPkcs1v15Sha256, pem)),
	);
	return { _tag: "PrivateKey", algorithm: "RS256", key, kid: undefined } as const;
});

export const appJwt = Effect.fnUntraced(
	function* (options: AppCredentials) {
		const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
		// GitHub documents an `exp` at most ten minutes ahead of its clock and an `iat` in the past; a minute of margin on each side absorbs clock drift.
		return yield* Jwt.sign(AppClaims, { exp: now + 540, iat: now - 60, iss: String(options.appId) }, yield* signingKey(options.privateKey), {
			typ: "JWT",
		});
	},
	Effect.mapError((cause) => new GitHubAppError({ reason: "sign" }, { cause })),
);
