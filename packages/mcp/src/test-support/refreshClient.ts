import { Effect, Schema } from "effect";
import type { SignedInClient } from "#test/signInClient.ts";

const Renewed = Schema.Struct({ accessToken: Schema.String, refreshToken: Schema.String }).pipe(
	Schema.encodeKeys({ accessToken: "access_token", refreshToken: "refresh_token" }),
);
const Refused = Schema.Struct({ error: Schema.String });

export const refreshClient = Effect.fnUntraced(function* (resource: string, client: SignedInClient): Effect.fn.Return<SignedInClient | string> {
	const { clientId, refreshToken, tokenEndpoint } = client;
	if (refreshToken === undefined) {
		return yield* Effect.die("This client was given no refresh token");
	}
	const response = yield* Effect.promise(() =>
		fetch(tokenEndpoint, {
			body: new URLSearchParams({ "client_id": clientId, "grant_type": "refresh_token", "refresh_token": refreshToken, resource }),
			method: "POST",
		}),
	);
	const answer: unknown = yield* Effect.promise(() => response.json());
	if (!response.ok) {
		const { error } = yield* Schema.decodeUnknownEffect(Refused)(answer).pipe(Effect.orDie);
		return `${response.status} ${error}`;
	}
	const renewed = yield* Schema.decodeUnknownEffect(Renewed)(answer).pipe(Effect.orDie);
	return { ...client, refreshToken: renewed.refreshToken, token: renewed.accessToken };
});
