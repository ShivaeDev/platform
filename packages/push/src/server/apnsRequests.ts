import { Cache, Clock, Effect, Redacted, Schema } from "effect";
import { Jwk, Jwt } from "effect/jose";
import { ApnsHosts } from "#server/ApnsHosts.ts";
import { apnsConnections } from "#server/adapters/apnsConnections.ts";
import type { ApnsRequest } from "#server/adapters/apnsExchange.ts";
import { apnsOutcome } from "#server/apnsOutcome.ts";
import { configError } from "#server/configError.ts";
import { PushUnavailable } from "#server/PushUnavailable.ts";

export interface ApnsSettings {
	readonly key: Redacted.Redacted<string>;
	readonly keyId: string;
	readonly teamId: string;
	readonly topic: string;
}

interface ApnsAddress {
	readonly environment: "development" | "production";
	readonly host: "channels" | "messages";
}

const ProviderClaims = Schema.Struct({ iat: Schema.Number, iss: Schema.String });

// Apple refuses a provider token older than an hour and throttles one renewed more often than every twenty minutes.
const PROVIDER_TOKEN_LIFETIME = "50 minutes";
const REQUEST_TIMEOUT = "10 seconds";

export const apnsRequests = Effect.fnUntraced(function* ({ key, keyId, teamId, topic }: ApnsSettings) {
	const signingKey = yield* Jwk.importPkcs8(key, "ES256").pipe(
		Effect.mapError(() => configError("APNS_KEY", "an EC P-256 private key in PKCS#8 PEM, as the .p8 file from Apple holds it")),
	);
	const providerTokens = yield* Cache.make({
		capacity: 1,
		lookup: () =>
			Effect.gen(function* () {
				const iat = Math.floor((yield* Clock.currentTimeMillis) / 1000);
				// The key was imported when the transport started, so signing these fixed claims can only fail on a defect.
				return yield* Jwt.sign(ProviderClaims, { iat, iss: teamId }, signingKey, { kid: keyId }).pipe(Effect.orDie);
			}),
		timeToLive: PROVIDER_TOKEN_LIFETIME,
	});
	const connections = yield* apnsConnections;
	const hosts = yield* ApnsHosts;
	return Effect.fn("PushTransport.apnsRequest")(function* ({ environment, host }: ApnsAddress, request: ApnsRequest) {
		const providerToken = yield* Cache.get(providerTokens, undefined);
		const origin = hosts[environment][host];
		const dropConnection = connections.discard(origin);
		const headers = { ...request.headers, authorization: `bearer ${Redacted.value(providerToken)}`, "content-type": "application/json" };
		const exchange = yield* connections.send(origin, { ...request, headers }).pipe(
			Effect.timeout(REQUEST_TIMEOUT),
			Effect.catch(() =>
				dropConnection.pipe(Effect.andThen(Effect.fail(new PushUnavailable({ provider: "APNs", reason: "the connection failed or timed out" })))),
			),
		);
		const expireProviderToken = Effect.asVoid(Cache.invalidateWhen(providerTokens, undefined, (token) => token === providerToken));
		return { exchange, outcome: apnsOutcome(exchange, { dropConnection, environment, expireProviderToken, topic }) };
	});
});
