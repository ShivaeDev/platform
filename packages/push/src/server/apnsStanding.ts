import { DateTime, Effect, Option } from "effect";
import type { ApnsExchange } from "#server/adapters/apnsExchange.ts";
import type { apnsRequests } from "#server/apnsRequests.ts";
import type { Standing, StandingChange, StandingChannel } from "#server/Standing.ts";
import { standingChangePayload, standingEndPayload, standingPayload } from "#server/standingPayloads.ts";

const nowInSeconds = Effect.map(DateTime.now, (now) => Math.floor(DateTime.toEpochMillis(now) / 1000));

// Apple keeps the last message of a channel for a phone that is offline, for eight hours at most.
const KEEPS_LAST_MESSAGE = 1;
const KEPT_SECONDS = 8 * 60 * 60;

function isGone({ body, status }: ApnsExchange) {
	return status === 400 && body.includes("ChannelNotRegistered");
}

export function apnsStanding(topic: string, request: Effect.Success<ReturnType<typeof apnsRequests>>): Standing {
	const channels = `/1/apps/${encodeURIComponent(topic)}/channels`;
	const broadcast = Effect.fnUntraced(function* ({ apns, channel }: StandingChannel, payload: (timestamp: number) => object) {
		const now = yield* nowInSeconds;
		const { exchange, outcome } = yield* request(
			{ environment: apns, host: "messages" },
			{
				body: JSON.stringify(payload(now)),
				headers: {
					"apns-channel-id": channel,
					"apns-expiration": `${now + KEPT_SECONDS}`,
					"apns-priority": "10",
					"apns-push-type": "liveactivity",
				},
				method: "POST",
				path: `/4/broadcasts/apps/${encodeURIComponent(topic)}`,
			},
		);
		if (!isGone(exchange)) {
			yield* outcome;
		}
	});
	return {
		change: Effect.fn("Standing.change")(function* ({ sealed, ...channel }: StandingChange) {
			yield* broadcast(channel, (now) => standingChangePayload(sealed, now));
		}),
		close: Effect.fn("Standing.close")(function* ({ apns, channel }: StandingChannel) {
			const { exchange, outcome } = yield* request(
				{ environment: apns, host: "channels" },
				{ headers: { "apns-channel-id": channel }, method: "DELETE", path: channels },
			);
			if (exchange.status !== 204 && !isGone(exchange)) {
				yield* outcome;
			}
		}),
		end: Effect.fn("Standing.end")(function* ({ apns, channel }: StandingChannel) {
			yield* broadcast({ apns, channel }, standingEndPayload);
		}),
		open: Effect.fn("Standing.open")(function* (apns) {
			const { exchange, outcome } = yield* request(
				{ environment: apns, host: "channels" },
				{
					body: JSON.stringify({ "message-storage-policy": KEEPS_LAST_MESSAGE, "push-type": "LiveActivity" }),
					headers: {},
					method: "POST",
					path: channels,
				},
			);
			if (exchange.status === 201 && exchange.channel !== undefined) {
				return Option.some(exchange.channel);
			}
			if (exchange.status !== 400) {
				yield* outcome;
			}
			yield* Effect.logWarning(
				`Apple gave the app no channel, so the iPhone gets a notification that does not stay. FeatureNotEnabled means that the App ID misses the Broadcast Capability: ${exchange.status} ${exchange.body}`,
			);
			return Option.none();
		}),
		start: Effect.fn("Standing.start")(function* ({ apns, channel, expiresAt, placeholder, quiet, sealed, starts }) {
			const now = yield* nowInSeconds;
			const { exchange, outcome } = yield* request(
				{ environment: apns, host: "messages" },
				{
					body: JSON.stringify(standingPayload({ channel, placeholder, quiet, sealed, timestamp: now })),
					headers: {
						"apns-priority": "10",
						"apns-push-type": "liveactivity",
						"apns-topic": `${topic}.push-type.liveactivity`,
						...(expiresAt === undefined ? {} : { "apns-expiration": `${Math.floor(DateTime.toEpochMillis(expiresAt) / 1000)}` }),
					},
					method: "POST",
					path: `/3/device/${encodeURIComponent(starts)}`,
				},
			);
			if (exchange.status === 400 || exchange.status === 410) {
				yield* Effect.logWarning(
					`Apple started nothing on the iPhone, which gets a notification that does not stay: ${exchange.status} ${exchange.body}`,
				);
				return "refused";
			}
			yield* outcome;
			return "started";
		}),
	};
}
