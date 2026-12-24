import { Effect } from "effect";
import { useEffect } from "react";
import { type ErrorReport, sendErrorReport } from "@shivaedev/contract/adapters/sendErrorReport.ts";

export function reportBrowserError(
	kind: ErrorReport["kind"],
	reason: unknown,
	{ id, message }: Partial<Pick<ErrorReport, "id" | "message">> = {},
): void {
	const error = reason instanceof Error ? reason : undefined;
	Effect.runFork(sendErrorReport({ id, kind, message: error?.message ?? message ?? String(reason), stack: error?.stack }));
}

export function useBrowserErrors() {
	useEffect(() => {
		function onError(event: ErrorEvent) {
			reportBrowserError("error", event.error, { message: event.message });
		}
		function onRejection(event: PromiseRejectionEvent) {
			reportBrowserError("unhandledrejection", event.reason);
		}
		window.addEventListener("error", onError);
		window.addEventListener("unhandledrejection", onRejection);
		return () => {
			window.removeEventListener("error", onError);
			window.removeEventListener("unhandledrejection", onRejection);
		};
	}, []);
}
