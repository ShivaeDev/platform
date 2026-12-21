import { Cache, Clock, DateTime, Duration, Effect, Exit, Option, Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { Jwk, Jwt } from "effect/jose";
import { makeApiClient } from "@shivaedev/http/apiClient.ts";
import { configError } from "#server/configError.ts";
import { type FcmError, fcmOutcome, grantOutcome } from "#server/fcmOutcome.ts";
import type { PushDelivery } from "#server/PushTransport.ts";
import { fcmMessage } from "#server/payloads.ts";

const ServiceAccount = Schema.fromJsonString(
	Schema.Struct({
		clientEmail: Schema.String,
		privateKey: Schema.String,
		privateKeyId: Schema.String,
		projectId: Schema.String,
		tokenUri: Schema.optionalKey(Schema.String),
	}).pipe(
		Schema.encodeKeys({
			clientEmail: "client_email",
			privateKey: "private_key",
			privateKeyId: "private_key_id",
			projectId: "project_id",
			tokenUri: "token_uri",
		}),
	),
);

const AccessToken = Schema.Struct({ accessToken: Schema.RedactedFromValue(Schema.String), expiresIn: Schema.Number }).pipe(
	Schema.encodeKeys({ accessToken: "access_token", expiresIn: "expires_in" }),
);

const GrantClaims = Schema.Struct({ aud: Schema.String, exp: Schema.Number, iat: Schema.Number, iss: Schema.String, scope: Schema.String });

const FcmErrorBody: Schema.Codec<FcmError> = Schema.Struct({
	error: Schema.Struct({
		details: Schema.optionalKey(
			Schema.Array(
				Schema.Struct({
					errorCode: Schema.optionalKey(Schema.String),
					fieldViolations: Schema.optionalKey(Schema.Array(Schema.Struct({ field: Schema.String }))),
				}),
			),
		),
		status: Schema.optionalKey(Schema.String),
	}),
});

function unusable() {
	return configError("FCM_SERVICE_ACCOUNT", "the JSON of a Firebase service account key, with an RSA private key");
}

const GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token";
const MESSAGING_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
// An access token is renewed five minutes before Google lets it lapse, so no send carries one that expires on its way.
const RENEWAL_MARGIN_SECONDS = 300;

export const fcmTransport = Effect.fnUntraced(function* (serviceAccount: Redacted.Redacted<string>) {
	const account = yield* Schema.decodeUnknownEffect(ServiceAccount)(Redacted.value(serviceAccount)).pipe(Effect.mapError(unusable));
	const signingKey = yield* Jwk.importPkcs8(Redacted.make(account.privateKey), "RS256").pipe(Effect.mapError(unusable));
	const tokenUri = account.tokenUri ?? GOOGLE_TOKEN_URI;
	const grants = yield* makeApiClient({ bodyLimit: 16 * 1024, schema: AccessToken, source: "google-oauth", timeout: "20 seconds" });
	const messages = yield* makeApiClient({
		bodyLimit: 64 * 1024,
		errorSchema: FcmErrorBody,
		schema: Schema.Struct({ name: Schema.String }),
		source: "fcm",
		timeout: "20 seconds",
	});
	const accessTokens = yield* Cache.makeWith(
		() =>
			Effect.gen(function* () {
				const iat = Math.floor((yield* Clock.currentTimeMillis) / 1000);
				const assertion = yield* Jwt.sign(
					GrantClaims,
					{ aud: tokenUri, exp: iat + 3600, iat, iss: account.clientEmail, scope: MESSAGING_SCOPE },
					signingKey,
					{ kid: account.privateKeyId },
				).pipe(Effect.orDie);
				const request = HttpClientRequest.post(tokenUri).pipe(
					HttpClientRequest.bodyUrlParams({ assertion: Redacted.value(assertion), "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer" }),
				);
				return yield* grants.write(request).pipe(Effect.catchTag("ApiClientError", grantOutcome));
			}),
		{
			capacity: 1,
			timeToLive: (exit) => (Exit.isSuccess(exit) ? Duration.seconds(Math.max(exit.value.expiresIn - RENEWAL_MARGIN_SECONDS, 0)) : Duration.zero),
		},
	);
	const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.projectId)}/messages:send`;
	function expire(refused: Redacted.Redacted<string>) {
		return Cache.getOption(accessTokens, undefined).pipe(
			Effect.flatMap((cached) =>
				Option.isSome(cached) && Redacted.value(cached.value.accessToken) === Redacted.value(refused)
					? Cache.invalidate(accessTokens, undefined)
					: Effect.void,
			),
		);
	}
	return Effect.fn("PushTransport.fcm")(function* ({ device, expiresAt, placeholder, sealed }: PushDelivery) {
		const { accessToken } = yield* Cache.get(accessTokens, undefined);
		const now = yield* DateTime.now;
		const ttl =
			expiresAt === undefined ? undefined : Math.max(Math.ceil((DateTime.toEpochMillis(expiresAt) - DateTime.toEpochMillis(now)) / 1000), 0);
		const request = yield* HttpClientRequest.post(endpoint).pipe(
			HttpClientRequest.bearerToken(accessToken),
			HttpClientRequest.bodyJson(fcmMessage(device.token, sealed, placeholder, ttl)),
			Effect.orDie,
		);
		return yield* messages.write(request).pipe(
			Effect.as("delivered" as const),
			Effect.catchTag("ApiClientError", (failure) => fcmOutcome(failure, expire(accessToken))),
		);
	});
});
