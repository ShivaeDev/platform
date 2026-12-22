import { DateTime, Effect, Option, Schema } from "effect";
import { RetryAt } from "@shivaedev/jobs/server/definition.ts";
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import type { ApnsExchange } from "#server/adapters/apnsConnections.ts";
import { PushRefused } from "#server/PushRefused.ts";
import type { DeliveryOutcome } from "#server/PushTransport.ts";
import { PushUnavailable } from "#server/PushUnavailable.ts";

const Answer = Schema.fromJsonString(Schema.Struct({ reason: Schema.String.check(Schema.isPattern(/^[A-Za-z]+$/u)) }));
const readReason = Schema.decodeUnknownOption(Answer);

// A wrong topic or a build signed for the other environment gives these too, so they keep the device and name what to check.
const TOKEN_REFUSED = new Set(["BadDeviceToken", "DeviceTokenNotForTopic"]);
const SERVER_SETTINGS = new Set(["BadTopic", "MissingTopic", "TopicDisallowed"]);
const RATE_LIMIT_WAIT = { seconds: 60 };

export interface ApnsAnswerContext {
	readonly dropConnection: Effect.Effect<void>;
	readonly environment: "development" | "production";
	readonly expireProviderToken: Effect.Effect<void>;
	readonly topic: string;
}

function tokenRefused(status: number, reason: string) {
	return status === 400 && TOKEN_REFUSED.has(reason);
}

function settingsRefused(status: number, reason: string) {
	return status === 403 || (status === 400 && SERVER_SETTINGS.has(reason));
}

function described(status: number, reason: string) {
	return reason === "" ? `${status}` : `${status} ${reason}`;
}

// Apple documents each answer's reason; the server's credentials and settings can be put right, the notification itself cannot.
export const apnsOutcome = Effect.fnUntraced(function* (
	exchange: ApnsExchange,
	context: ApnsAnswerContext,
): Effect.fn.Return<DeliveryOutcome, PermanentFailure | PushRefused | PushUnavailable | RetryAt> {
	const { status } = exchange;
	if (status === 200) {
		return "delivered";
	}
	if (status === 410) {
		return "gone";
	}
	const reason = Option.match(readReason(exchange.body), { onNone: () => "", onSome: (body) => body.reason });
	const answer = described(status, reason);
	if (tokenRefused(status, reason)) {
		const host = context.environment === "development" ? "sandbox" : "production";
		return yield* new PermanentFailure({ reason: `APNs refused the notification: ${answer} for topic ${context.topic} on the ${host} host` });
	}
	if (status === 400 && reason === "IdleTimeout") {
		yield* context.dropConnection;
		return yield* new PushUnavailable({ provider: "APNs", reason: answer });
	}
	if (settingsRefused(status, reason)) {
		if (reason === "ExpiredProviderToken") {
			yield* context.expireProviderToken;
		}
		return yield* new PushRefused({ provider: "APNs", reason: answer });
	}
	if (status === 429) {
		return yield* new RetryAt({ at: DateTime.add(yield* DateTime.now, RATE_LIMIT_WAIT), reason: `APNs answered ${answer}` });
	}
	if (status >= 500) {
		return yield* new PushUnavailable({ provider: "APNs", reason: answer });
	}
	return yield* new PermanentFailure({ reason: `APNs refused the notification: ${answer}` });
});
