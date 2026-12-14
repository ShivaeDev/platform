import { Clock, type Duration, Effect, Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { signToken } from "#server/release/adapters/signToken.ts";
import type { PlayAccount } from "#server/release/android/playAccount.ts";
import { askStore } from "#server/release/askStore.ts";

const STORE = "Google Play";
const TOKENS = "https://oauth2.googleapis.com/token";
const LIFETIME_SECONDS = 60 * 60;

const Token = Schema.Struct({ accessToken: Schema.String }).pipe(Schema.encodeKeys({ accessToken: "access_token" }));

// Signs in to Google as the service account. The answer allows Google Play's publishing API for an hour.
export const playToken = Effect.fn("Native.playToken")(function* ({ email, key }: PlayAccount) {
	const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
	const claims = { aud: TOKENS, exp: now + LIFETIME_SECONDS, iat: now, iss: email, scope: "https://www.googleapis.com/auth/androidpublisher" };
	const assertion = yield* signToken("RS256", key, {}, claims);
	const request = HttpClientRequest.post(TOKENS).pipe(
		HttpClientRequest.bodyUrlParams({ "assertion": Redacted.value(assertion), "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer" }),
	);
	return Redacted.make((yield* askStore(STORE, request, Token)).accessToken);
});

export const askPlay = Effect.fn("Native.askPlay")(function* <TSchema extends Schema.Constraint>(
	token: Redacted.Redacted,
	request: HttpClientRequest.HttpClientRequest,
	schema: TSchema,
	timeout?: Duration.Input,
) {
	return yield* askStore(STORE, request.pipe(HttpClientRequest.bearerToken(token)), schema, timeout);
});
