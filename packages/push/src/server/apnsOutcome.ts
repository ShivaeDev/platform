import { Effect, Option, Schema } from "effect";
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import type { ApnsExchange } from "#server/adapters/apnsConnections.ts";
import { PushRefused } from "#server/PushRefused.ts";
import type { DeliveryOutcome } from "#server/PushTransport.ts";
import { PushUnavailable } from "#server/PushUnavailable.ts";

const Answer = Schema.fromJsonString(Schema.Struct({ reason: Schema.String.check(Schema.isPattern(/^[A-Za-z]+$/u)) }));
const readReason = Schema.decodeUnknownOption(Answer);

const DEAD_TOKEN = new Set(["BadDeviceToken", "DeviceTokenNotForTopic"]);
const EXPIRED_TOKEN = new Set(["ExpiredProviderToken", "InvalidProviderToken"]);
const SERVER_SETTINGS = new Set(["BadTopic", "MissingTopic", "TopicDisallowed"]);

// Apple documents each answer's reason; the server's credentials and settings can be put right, the notification itself cannot.
export const apnsOutcome = Effect.fnUntraced(function* (
	exchange: ApnsExchange,
	expireProviderToken: Effect.Effect<void>,
): Effect.fn.Return<DeliveryOutcome, PermanentFailure | PushRefused | PushUnavailable> {
	const { status } = exchange;
	if (status === 200) {
		return "delivered";
	}
	const reason = Option.match(readReason(exchange.body), { onNone: () => "", onSome: (body) => body.reason });
	const answer = reason === "" ? `${status}` : `${status} ${reason}`;
	if (status === 410 || (status === 400 && DEAD_TOKEN.has(reason))) {
		return "gone";
	}
	if (status === 403 || (status === 400 && SERVER_SETTINGS.has(reason))) {
		if (EXPIRED_TOKEN.has(reason)) {
			yield* expireProviderToken;
		}
		return yield* new PushRefused({ provider: "APNs", reason: answer });
	}
	if (status === 429 || status >= 500) {
		return yield* new PushUnavailable({ provider: "APNs", reason: answer });
	}
	return yield* new PermanentFailure({ reason: `APNs refused the notification: ${answer}` });
});
