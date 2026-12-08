import { Clock, Config, Effect, Redacted, Schema, SchemaIssue } from "effect";
import { KeyFormat, Signature } from "effect/crypto";
import { type Jwk, Jwt } from "effect/jose";
import { GitHubAppError } from "#errors.ts";

export interface AppCredentials {
	readonly appId: number;
	readonly privateKey: Redacted.Redacted<string>;
}

export interface AppSigner {
	readonly appId: number;
	readonly key: Jwk.PrivateKey;
}

const AppClaims = Schema.Struct({ exp: Schema.Number, iat: Schema.Number, iss: Schema.String });

const unusableKey = new Config.ConfigError(
	new Schema.SchemaError(
		new SchemaIssue.Pointer(["GITHUB_APP_PRIVATE_KEY"], new SchemaIssue.InvalidValue({ expected: "an RSA private key in PKCS#1 or PKCS#8 PEM" })),
	),
);

// GitHub issues App keys as PKCS#1 PEM, which Jwk.importPkcs8 does not read; a key converted to PKCS#8 signs the same way.
// The refusal names the variable but carries no input, so the key never reaches the error.
export const appSigner = Effect.fnUntraced(function* ({ appId, privateKey }: AppCredentials) {
	const pem = Redacted.value(privateKey);
	const key = yield* KeyFormat.decodePrivate(KeyFormat.pem(KeyFormat.pkcs1), Signature.rsaPkcs1v15Sha256, pem).pipe(
		Effect.catch(() => KeyFormat.decodePrivate(KeyFormat.pem(KeyFormat.pkcs8), Signature.rsaPkcs1v15Sha256, pem)),
		Effect.mapError(() => unusableKey),
	);
	return { appId, key: { _tag: "PrivateKey", algorithm: "RS256", key, kid: undefined } } satisfies AppSigner;
});

export const appJwt = Effect.fnUntraced(
	function* ({ appId, key }: AppSigner) {
		const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
		// GitHub documents an `exp` at most ten minutes ahead of its clock and an `iat` in the past; a minute of margin on each side absorbs clock drift.
		return yield* Jwt.sign(AppClaims, { exp: now + 540, iat: now - 60, iss: String(appId) }, key, { typ: "JWT" });
	},
	Effect.mapError((cause) => new GitHubAppError({ reason: "sign" }, { cause })),
);
