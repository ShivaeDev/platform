import { type Cause, Option } from "effect";
import { useContext, useEffect, useRef } from "react";
import type { FailureChoices } from "@shivaedev/client/failureChoices.ts";
import { FailureHostContext } from "#client/FailureHostContext.ts";
import { joinNotice, type Reader } from "#client/joinNotice.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { refreshNotice } from "#client/refreshNotice.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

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
	const latest = useLatestCallback(() => ({ refresh, told }));
	const readerRef = useRef<Reader | undefined>(undefined);
	const key = told?.key;
	useEffect(() => {
		const words = latest().told;
		if (key === undefined || words === undefined || store === undefined) {
			return;
		}
		const reader = joinNotice(words, () => latest().refresh(), { host, store });
		readerRef.current = reader;
		return () => {
			readerRef.current = undefined;
			reader.leave();
		};
	}, [host, key, latest, store]);
	useEffect(() => {
		if (cause !== undefined) {
			readerRef.current?.failedAgain();
		}
	}, [cause]);
}
