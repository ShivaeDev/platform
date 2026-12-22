import { type Cause, Option } from "effect";
import { useContext, useEffect, useInsertionEffect, useRef } from "react";
import { FailureHostContext } from "#client/FailureHostContext.ts";
import type { FailureChoices } from "#client/failures.ts";
import { joinNotice, type Reader } from "#client/joinNotice.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { refreshNotice } from "#client/refreshNotice.ts";

// A query with data on screen keeps showing it when it cannot be read again, so the notice host says why until the query next succeeds.
export function useRefreshFailures(
	failed: Option.Option<Cause.Cause<unknown>>,
	refresh: () => void,
	failures: FailureChoices["failures"],
	shown: boolean,
): void {
	const store = useContext(NoticeContext);
	const host = useContext(FailureHostContext);
	const cause = shown ? Option.getOrUndefined(failed) : undefined;
	const told = cause && refreshNotice(cause, { failures });
	const latestRef = useRef({ refresh, told });
	const readerRef = useRef<Reader | undefined>(undefined);
	useInsertionEffect(() => {
		latestRef.current = { refresh, told };
	}, [refresh, told]);
	const key = told?.key;
	useEffect(() => {
		const { told: latest } = latestRef.current;
		if (key === undefined || latest === undefined || store === undefined) {
			return;
		}
		const reader = joinNotice(latest, () => latestRef.current.refresh(), { host, store });
		readerRef.current = reader;
		return () => {
			readerRef.current = undefined;
			const pageLeft = latestRef.current.told?.key === key;
			reader.leave(pageLeft && !latest.retries ? "stays" : "goes");
		};
	}, [host, key, store]);
	useEffect(() => {
		if (cause !== undefined) {
			readerRef.current?.failedAgain();
		}
	}, [cause]);
}
