import { verifyJwsAccessToken } from "better-auth/oauth2";
import { Effect, Option, Schema, SchemaIssue } from "effect";
import { redact } from "@shivaedev/errors/redact.ts";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";

type KeySource = Extract<Parameters<typeof verifyJwsAccessToken>[1]["jwksFetch"], (...args: never) => unknown>;

export interface SigningAuth {
	readonly api: { readonly getJwks: KeySource };
}

const INVALID_TOKEN_ERRORS = new Set([
	"ERR_JWT_EXPIRED",
	"ERR_JWT_CLAIM_VALIDATION_FAILED",
	"ERR_JWT_INVALID",
	"ERR_JWS_INVALID",
	"ERR_JWS_SIGNATURE_VERIFICATION_FAILED",
	"ERR_JWKS_NO_MATCHING_KEY",
	"ERR_JOSE_ALG_NOT_ALLOWED",
	"ERR_JOSE_NOT_SUPPORTED",
]);

const AccessTokenClaims = Schema.Struct({
	clientId: Schema.String,
	// A token bound to a key is worth nothing without that key's proof, and this endpoint reads none.
	cnf: Schema.optionalKey(Schema.Never),
	grantId: Schema.String,
	scope: Schema.String.check(Schema.makeFilter((scope) => scope.split(" ").includes("mcp"))),
	sub: Schema.String,
}).pipe(Schema.encodeKeys({ clientId: "client_id", grantId: "grant_id" }));

const claimIssues = SchemaIssue.makeFormatterStandardSchemaV1();

function refusedClaim(cause: unknown) {
	if (Schema.isSchemaError(cause)) {
		return claimIssues(cause.issue).issues[0]?.path?.[0];
	}
	return cause instanceof Error ? Reflect.get(cause, "claim") : undefined;
}

// Better Auth throws a TypeError for a token whose header it cannot read, and never for a key set it cannot fetch.
function isInvalidToken(cause: unknown) {
	return (
		Schema.isSchemaError(cause)
		|| cause instanceof TypeError
		|| (cause instanceof Error && INVALID_TOKEN_ERRORS.has(String(Reflect.get(cause, "code"))))
	);
}

const refuse = Effect.fnUntraced(function* (cause: unknown) {
	if (!isInvalidToken(cause)) {
		yield* Effect.logError("MCP authentication verification failed", redact(cause));
		return yield* new AuthUnavailable({ message: "Authentication is temporarily unavailable" });
	}
	const claim = refusedClaim(cause);
	if (claim !== undefined) {
		yield* Effect.logWarning(`MCP access token has a missing or invalid ${String(claim)} claim`);
	}
	return Option.none();
});

// The auth instance that signs the tokens runs in this process, so its keys never travel over HTTP; Better Auth caches them under it.
export function accessTokenVerifier(auth: SigningAuth, audience: string, issuer: string) {
	return (token: string) =>
		Effect.tryPromise(() =>
			verifyJwsAccessToken(token, { jwksCacheKey: auth, jwksFetch: () => auth.api.getJwks(), verifyOptions: { audience, issuer } }),
		).pipe(
			Effect.mapError(({ cause }) => cause),
			Effect.flatMap(Schema.decodeUnknownEffect(AccessTokenClaims)),
			Effect.map(Option.some),
			Effect.catch(refuse),
		);
}
