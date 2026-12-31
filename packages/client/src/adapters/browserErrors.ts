import { Effect, Layer } from "effect";
import { type ErrorReport, sendErrorReport } from "@shivaedev/contract/sendErrorReport.ts";

export function reportBrowserError(
	kind: ErrorReport["kind"],
	reason: unknown,
	{ id, message }: Partial<Pick<ErrorReport, "id" | "message">> = {},
): void {
	const error = reason instanceof Error ? reason : undefined;
	Effect.runFork(sendErrorReport({ id, kind, message: error?.message ?? message ?? String(reason), stack: error?.stack }));
}

function onError(event: ErrorEvent) {
	reportBrowserError("error", event.error, { message: event.message });
}

function onRejection(event: PromiseRejectionEvent) {
	reportBrowserError("unhandledrejection", event.reason);
}

// Tells the host of what breaks on this page and nobody caught, for as long as the page stands.
export function watchBrowserErrors(): () => void {
	window.addEventListener("error", onError);
	window.addEventListener("unhandledrejection", onRejection);
	return () => {
		window.removeEventListener("error", onError);
		window.removeEventListener("unhandledrejection", onRejection);
	};
}

export const browserErrors = Layer.effectDiscard(Effect.acquireRelease(Effect.sync(watchBrowserErrors), (stop) => Effect.sync(stop)));
