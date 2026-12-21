import { Effect } from "effect";
import type { ApiClientFailure } from "@shivaedev/http/apiClient.ts";
import { RetryAt } from "@shivaedev/jobs/server/definition.ts";
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import { PushRefused } from "#server/PushRefused.ts";
import type { DeliveryOutcome } from "#server/PushTransport.ts";
import { PushUnavailable } from "#server/PushUnavailable.ts";

export interface FcmError {
	readonly error: {
		readonly details?: ReadonlyArray<{
			readonly errorCode?: string | undefined;
			readonly fieldViolations?: ReadonlyArray<{ readonly field: string }> | undefined;
		}>;
		readonly status?: string | undefined;
	};
}

function namesToken(body: FcmError | undefined) {
	return (body?.error.details ?? []).some(
		({ errorCode, fieldViolations }) => errorCode === "UNREGISTERED" || (fieldViolations ?? []).some(({ field }) => field === "message.token"),
	);
}

function unavailable(failure: ApiClientFailure<unknown>) {
	return new PushUnavailable({ provider: "FCM", reason: failure.status === undefined ? failure.reason : `${failure.status}` });
}

// Google documents FCM's answers: 404 and a 400 that names the token mean the app is gone from that device.
export const fcmOutcome = Effect.fnUntraced(function* (
	failure: ApiClientFailure<FcmError>,
	expireAccessToken: Effect.Effect<void>,
): Effect.fn.Return<DeliveryOutcome, PermanentFailure | PushRefused | PushUnavailable | RetryAt> {
	const { status } = failure;
	if (status === undefined) {
		return yield* unavailable(failure);
	}
	const code = failure.errorBody?.error.status;
	const answer = code === undefined ? `${status}` : `${status} ${code}`;
	if (status === 404 || (status === 400 && namesToken(failure.errorBody))) {
		return "gone";
	}
	if (status === 401 || status === 403) {
		yield* expireAccessToken;
		return yield* new PushRefused({ provider: "FCM", reason: answer });
	}
	if (status === 429 && failure.retryAfter !== undefined) {
		return yield* new RetryAt({ at: failure.retryAfter, reason: "FCM rate limit" });
	}
	if (status === 429 || status >= 500) {
		return yield* unavailable(failure);
	}
	return yield* new PermanentFailure({ reason: `FCM refused the notification: ${answer}` });
});

// The OAuth grant fails on the service account itself, which an operator can replace, or on Google being unavailable.
export const grantOutcome = Effect.fnUntraced(function* (failure: ApiClientFailure<unknown>): Effect.fn.Return<never, PushRefused | PushUnavailable> {
	const { status } = failure;
	if (status === undefined || status === 429 || status >= 500) {
		return yield* unavailable(failure);
	}
	return yield* new PushRefused({ provider: "FCM", reason: `the OAuth grant answered ${status}` });
});
