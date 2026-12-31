import { Cause, Option, Result } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useEffect, useRef } from "react";
import { reportBrowserError } from "@shivaedev/client/adapters/browserErrors.ts";
import { crashMessage } from "#client/crashReports.ts";
import type { QueryState } from "#client/resultState.ts";

export interface QueryDefect {
	readonly cause: Cause.Cause<never>;
	readonly retry: () => void;
}

const causesReportedByAnyView = new WeakSet<Cause.Cause<unknown>>();

export function defectOf(result: AsyncResult.AsyncResult<unknown, unknown>): Option.Option<unknown> {
	return Option.flatMap(AsyncResult.cause(result), (cause) => Result.getSuccess(Cause.findDefect(cause)));
}

// No error boundary sees a crash that stays in view, so this sends the report the boundary would have sent. A query that reads again on its own can
// crash each time, and the host limits reports, so a crash counts once until the query answers or the viewer asks for another try.
export function useQueryDefect<A, E>({ refresh, result }: QueryState<A, E>): Option.Option<QueryDefect> {
	const messagesRef = useRef(new Set<string>());
	const defect = defectOf(result);
	useEffect(() => {
		if (AsyncResult.isSuccess(result)) {
			messagesRef.current.clear();
		}
		const crashed = defectOf(result);
		if (!AsyncResult.isFailure(result) || result.waiting || Option.isNone(crashed)) {
			return;
		}
		const message = crashMessage(crashed.value);
		if (!(messagesRef.current.has(message) || causesReportedByAnyView.has(result.cause))) {
			causesReportedByAnyView.add(result.cause);
			reportBrowserError("error", crashed.value);
		}
		messagesRef.current.add(message);
	}, [result]);
	function retry() {
		messagesRef.current.clear();
		// An effect built once dies with the same cause on every run.
		if (AsyncResult.isFailure(result)) {
			causesReportedByAnyView.delete(result.cause);
		}
		refresh();
	}
	return Option.map(defect, (value) => ({ cause: Cause.die(value), retry }));
}
