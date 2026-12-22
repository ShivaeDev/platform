import { Effect, Schema } from "effect";
import type { McpHost } from "#test/McpHost.ts";

const Claims = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));
const OTHER_APP = "https://other.test";

export const BAD_TOKENS = {
	"bound to a key": { cnf: { jkt: "a-key" } },
	expired: { exp: 1 },
	"for another app": { aud: `${OTHER_APP}/mcp` },
	"from another issuer": { iss: OTHER_APP },
	// Better Auth reads the client from azp when a token has one.
	"without a client": { azp: undefined, "client_id": undefined },
	"without a grant": { "grant_id": undefined },
	"without a user": { sub: undefined },
	"without the mcp scope": { scope: "offline_access" },
} as const;

function part(value: unknown) {
	return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function claimsOf(token: string) {
	return Schema.decodeUnknownEffect(Claims)(Buffer.from(token.split(".")[1] ?? "", "base64url").toString()).pipe(Effect.orDie);
}

// Signed by the app's own key, so only the changed claim is wrong with it.
export const signedWith = Effect.fnUntraced(function* ({ auth }: McpHost, token: string, changes: Readonly<Record<string, unknown>>) {
	const payload = { ...(yield* claimsOf(token)), ...changes };
	return (yield* Effect.promise(() => auth.api.signJWT({ body: { payload } }))).token;
});

export const alteredToken = Effect.fnUntraced(function* (token: string, sub: string) {
	const [header, , signature] = token.split(".");
	return `${header}.${part({ ...(yield* claimsOf(token)), sub })}.${signature}`;
});

export function strangersToken(token: string) {
	const [, claims, signature] = token.split(".");
	return `${part({ alg: "EdDSA", kid: "a-strangers-key" })}.${claims}.${signature}`;
}

export const grantOf = Effect.fnUntraced(function* (token: string) {
	return (yield* claimsOf(token)).grant_id;
});
