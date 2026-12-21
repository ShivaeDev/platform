import { DateTime, Effect } from "effect";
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

const RATE_LIMIT_WAIT = { seconds: 60 };

function unregistered(body: FcmError | undefined) {
	return (body?.error.details ?? []).some(({ errorCode }) => errorCode === "UNREGISTERED");
}

function namesToken(body: FcmError | undefined) {
	return (
		body?.error.status === "INVALID_ARGUMENT"
		&& (body.error.details ?? []).some(({ fieldViolations }) => (fieldViolations ?? []).some(({ field }) => field === "message.token"))
	);
}

function unavailable(failure: ApiClientFailure<unknown>) {
	return new PushUnavailable({ provider: "FCM", reason: failure.status === undefined ? failure.reason : `${failure.status}` });
}

// Only UNREGISTERED and an invalid argument naming the token mean the app is gone from that device; a bare 404 can be a wrong project.
export const fcmOutcome = Effect.fnUntraced(function* (
	failure: ApiClientFailure<FcmError>,
	expireAccessToken: Effect.Effect<void, PushRefused | PushUnavailable>,
): Effect.fn.Return<DeliveryOutcome, PermanentFailure | PushRefused | PushUnavailable | RetryAt> {
	const { status } = failure;
	if (status === undefined) {
		return yield* unavailable(failure);
	}
	const code = failure.errorBody?.error.status;
	const answer = code === undefined ? `${status}` : `${status} ${code}`;
	if (unregistered(failure.errorBody) || (status === 400 && namesToken(failure.errorBody))) {
		return "gone";
	}
	if (status === 401 || status === 403) {
		if (status === 401) {
			yield* expireAccessToken;
		}
		return yield* new PushRefused({ provider: "FCM", reason: answer });
	}
	if (failure.retryAfter !== undefined && (status === 429 || status === 503)) {
		return yield* new RetryAt({ at: failure.retryAfter, reason: `FCM answered ${answer}` });
	}
	if (status === 429) {
		return yield* new RetryAt({ at: DateTime.add(yield* DateTime.now, RATE_LIMIT_WAIT), reason: `FCM answered ${answer}` });
	}
	if (status >= 500) {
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
