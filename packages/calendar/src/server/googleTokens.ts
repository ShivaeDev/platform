import { Config, Effect, Option, Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { type ApiClientFailure, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { CALLBACK_PATH } from "#server/calendarCallback.ts";
import { calendarUnavailable } from "#server/calendarUnavailable.ts";
import { CalendarAccessLost } from "#server/failures.ts";

// The first may only see when the person is busy. The second may only touch calendars that this app made.
const SCOPES = ["https://www.googleapis.com/auth/calendar.freebusy", "https://www.googleapis.com/auth/calendar.app.created"];

const Token = Schema.Struct({
	accessToken: Schema.RedactedFromValue(Schema.String),
	refreshToken: Schema.optionalKey(Schema.RedactedFromValue(Schema.String)),
	scope: Schema.String,
}).pipe(Schema.encodeKeys({ accessToken: "access_token", refreshToken: "refresh_token" }));
const TokenError = Schema.Struct({ error: Schema.String });

function refused(failure: ApiClientFailure<typeof TokenError.Type>) {
	return calendarUnavailable(failure, failure.errorBody?.error);
}

export const googleTokens = Effect.fnUntraced(function* (clientId: string) {
	const clientSecret = yield* Config.Redacted("GOOGLE_CALENDAR_CLIENT_SECRET");
	const redirectUri = `${(yield* publicOrigin).origin}${CALLBACK_PATH}`;
	const client = yield* makeApiClient({ bodyLimit: 16 * 1024, errorSchema: TokenError, schema: Token, source: "google-oauth" });

	function ask(grant: Readonly<Record<string, string>>) {
		return client.write(
			HttpClientRequest.post("https://oauth2.googleapis.com/token").pipe(
				HttpClientRequest.bodyUrlParams({ "client_id": clientId, "client_secret": Redacted.value(clientSecret), ...grant }),
			),
		);
	}

	return {
		authorizeUrl: (state: string) => {
			const page = new URL("https://accounts.google.com/o/oauth2/v2/auth");
			page.search = new URLSearchParams({
				"access_type": "offline",
				"client_id": clientId,
				// Google gives a refresh token only on a consent, so a person who connects again must see the page again.
				"prompt": "consent",
				"redirect_uri": redirectUri,
				"response_type": "code",
				"scope": SCOPES.join(" "),
				state,
			}).toString();
			return page.href;
		},
		exchange: Effect.fnUntraced(function* (code: string) {
			const answer = yield* ask({ code, "grant_type": "authorization_code", "redirect_uri": redirectUri }).pipe(Effect.mapError(refused));
			const given = new Set(answer.scope.split(" "));
			return answer.refreshToken !== undefined && SCOPES.every((scope) => given.has(scope))
				? Option.some({ accessToken: answer.accessToken, refreshToken: answer.refreshToken })
				: Option.none();
		}),
		renew: Effect.fnUntraced(function* (refreshToken: Redacted.Redacted<string>) {
			const { accessToken } = yield* ask({ "grant_type": "refresh_token", "refresh_token": Redacted.value(refreshToken) }).pipe(
				Effect.mapError((failure) => (failure.errorBody?.error === "invalid_grant" ? new CalendarAccessLost() : refused(failure))),
			);
			return accessToken;
		}),
		revoke: Effect.fnUntraced(function* (refreshToken: Redacted.Redacted<string>) {
			const request = HttpClientRequest.post("https://oauth2.googleapis.com/revoke").pipe(
				HttpClientRequest.bodyUrlParams({ token: Redacted.value(refreshToken) }),
			);
			yield* client.send(request).pipe(Effect.mapError(refused));
		}),
	};
});
