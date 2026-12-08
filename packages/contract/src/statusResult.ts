import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { LiveStatus } from "#live.ts";

export function statusResult<A>(
	{ connection, failure, rereading }: LiveStatus<unknown>,
	previous: Option.Option<AsyncResult.AsyncResult<A, unknown>>,
): AsyncResult.AsyncResult<A, unknown> | undefined {
	const shownFailure = Option.isSome(previous) && AsyncResult.isFailure(previous.value);
	// A refresh reopens a failed subscription from "connecting", and a resume reopens it while it is rereading, so the failure it keeps
	// showing is now being read again. A retry on the backoff leaves the failure settled: an outage would otherwise show as loading.
	if (connection === "connecting" || rereading) {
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
