import { DateTime, Effect } from "effect";
import { type ApnsSettings, apnsRequests } from "#server/apnsRequests.ts";
import { apnsStanding } from "#server/apnsStanding.ts";
import type { PushDelivery } from "#server/PushTransport.ts";
import { apnsPayload } from "#server/payloads.ts";

export const apnsTransport = Effect.fnUntraced(function* (settings: ApnsSettings) {
	const request = yield* apnsRequests(settings);
	const deliver = Effect.fn("PushTransport.deliver")(function* ({ collapseId, device, expiresAt, placeholder, sealed }: PushDelivery) {
		const { outcome } = yield* request(
			{ environment: device.apns ?? "production", host: "messages" },
			{
				body: JSON.stringify(apnsPayload(sealed, placeholder)),
				headers: {
					"apns-collapse-id": collapseId,
					"apns-priority": "10",
					"apns-push-type": "alert",
					"apns-topic": settings.topic,
					...(expiresAt === undefined ? {} : { "apns-expiration": `${Math.floor(DateTime.toEpochMillis(expiresAt) / 1000)}` }),
				},
				method: "POST",
				path: `/3/device/${encodeURIComponent(device.token)}`,
			},
		);
		return yield* outcome;
	});
	return { deliver, standing: apnsStanding(settings.topic, request) };
});
