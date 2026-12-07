import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { LiveStatus } from "#live.ts";

export function statusResult<A>(
	{ connection, failure }: LiveStatus<unknown>,
	previous: Option.Option<AsyncResult.AsyncResult<A, unknown>>,
): AsyncResult.AsyncResult<A, unknown> | undefined {
	// A refresh reopens a failed subscription from "connecting", and the failure it keeps showing is now being read again.
	if (connection === "connecting") {
		return Option.isSome(previous) && AsyncResult.isFailure(previous.value) && !previous.value.waiting
			? AsyncResult.waiting(previous.value)
			: undefined;
	}
	if (Option.isNone(failure)) {
		return undefined;
	}
	// A subscription that keeps retrying before its first result would leave the query waiting with nothing to show, so its
	// failure settles the query while the retries continue; a later result replaces it.
	const unsettled = Option.isNone(previous) || AsyncResult.isInitial(previous.value);
	return connection === "failed" || (connection === "reconnecting" && unsettled) ? AsyncResult.failure(failure.value) : undefined;
}
