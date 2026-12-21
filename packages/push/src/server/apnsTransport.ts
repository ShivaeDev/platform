import { Cache, Clock, Effect, Redacted, Schema } from "effect";
import { Jwk, Jwt } from "effect/jose";
import { ApnsHosts } from "#server/ApnsHosts.ts";
import { apnsConnections } from "#server/adapters/apnsConnections.ts";
import { apnsOutcome } from "#server/apnsOutcome.ts";
import { configError } from "#server/configError.ts";
import type { PushDelivery } from "#server/PushTransport.ts";
import { PushUnavailable } from "#server/PushUnavailable.ts";
import { apnsPayload } from "#server/payloads.ts";

export interface ApnsSettings {
	readonly key: Redacted.Redacted<string>;
	readonly keyId: string;
	readonly teamId: string;
	readonly topic: string;
}

const ProviderClaims = Schema.Struct({ iat: Schema.Number, iss: Schema.String });

// Apple refuses a provider token older than an hour and throttles one renewed more often than every twenty minutes.
const PROVIDER_TOKEN_LIFETIME = "50 minutes";

export const apnsTransport = Effect.fnUntraced(function* ({ key, keyId, teamId, topic }: ApnsSettings) {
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
	return Effect.fn("PushTransport.apns")(function* ({ collapseId, device, placeholder, sealed }: PushDelivery) {
		const providerToken = yield* Cache.get(providerTokens, undefined);
		const headers = {
			"apns-priority": "10",
			"apns-push-type": "alert",
			"apns-topic": topic,
			authorization: `bearer ${Redacted.value(providerToken)}`,
			"content-type": "application/json",
			...(collapseId === undefined ? {} : { "apns-collapse-id": collapseId }),
		};
		const exchange = yield* connections
			.post(
				hosts[device.apns ?? "production"],
				`/3/device/${encodeURIComponent(device.token)}`,
				headers,
				JSON.stringify(apnsPayload(sealed, placeholder)),
			)
			.pipe(
				Effect.timeout("20 seconds"),
				Effect.mapError(() => new PushUnavailable({ provider: "APNs", reason: "the connection failed or timed out" })),
			);
		return yield* apnsOutcome(exchange, Cache.invalidate(providerTokens, undefined));
	});
});
