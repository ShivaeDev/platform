import { Cause, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useEffect } from "react";
import { firstUnauthorized } from "@shivaedev/client/sessionRecheck.ts";
import { useSessionRecheck } from "#client/sessionBoundary.ts";

export function useRecheckOnUnauthorized<A, E>(result: AsyncResult.AsyncResult<A, E>): void {
	const recheck = useSessionRecheck();
	useEffect(() => {
		if (AsyncResult.isFailure(result) && Option.exists(Cause.findErrorOption(result.cause), firstUnauthorized)) {
			recheck();
		}
	}, [recheck, result]);
}
