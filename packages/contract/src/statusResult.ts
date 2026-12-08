import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { LiveStatus } from "#live.ts";

export function statusResult<A>(
	{ connection, failure }: LiveStatus<unknown>,
	previous: Option.Option<AsyncResult.AsyncResult<A, unknown>>,
): AsyncResult.AsyncResult<A, unknown> | undefined {
	const shownFailure = Option.isSome(previous) && AsyncResult.isFailure(previous.value);
	// Only a refresh reopens a failed subscription from "connecting"; a retry or a resume rereads while the failure stays settled, so an
	// outage does not show as loading.
	if (connection === "connecting") {
		return shownFailure && !previous.value.waiting ? AsyncResult.waiting(previous.value) : undefined;
	}
	if (Option.isNone(failure)) {
		return undefined;
	}
	// A subscription that keeps retrying before its first result would leave the query waiting with nothing to show, so its
	// failure settles the query while the retries continue; a later result replaces it, and a lost reread keeps the shown answer.
	const unsettled = Option.isNone(previous) || AsyncResult.isInitial(previous.value);
	if (connection === "failed" || (connection === "reconnecting" && unsettled)) {
		return AsyncResult.failure(failure.value);
	}
	return shownFailure && previous.value.waiting ? AsyncResult.failure(previous.value.cause) : undefined;
}
