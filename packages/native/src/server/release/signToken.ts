import { Data, Effect, type Redacted, Schema } from "effect";
import { Jwk, Jwt } from "effect/jose";
import { signatures } from "#feed/verifyRelease.ts";

export class UnreadableKey extends Data.TaggedError("UnreadableKey") {}

const Claims = Schema.Struct({
	aud: Schema.String,
	exp: Schema.Number,
	iat: Schema.Number,
	iss: Schema.String,
	scope: Schema.optionalKey(Schema.String),
});

// A signed token that a store accepts in place of a login.
export const signToken = Effect.fn("Native.signToken")(
	function* (algorithm: "ES256" | "RS256", privateKey: Redacted.Redacted, claims: typeof Claims.Type, kid?: string) {
		const key = yield* Jwk.importPkcs8(privateKey, algorithm, { kid });
		return yield* Jwt.sign(Claims, claims, key, { typ: "JWT" });
	},
	Effect.mapError(() => new UnreadableKey()),
	Effect.provide(signatures),
);
