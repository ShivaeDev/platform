import { useEffect } from "react";

export function reportBrowserError(kind: "error" | "unhandledrejection", reason: unknown, message?: string): void {
	const error = reason instanceof Error ? reason : undefined;
	void fetch("/_platform/errors", {
		body: JSON.stringify({
			kind,
			message: (error?.message ?? message ?? String(reason)).slice(0, 2048),
			stack: error?.stack?.slice(0, 8192),
			url: window.location.href.slice(0, 2048),
		}),
		headers: { "content-type": "application/json" },
		keepalive: true,
		method: "POST",
	}).catch(() => undefined);
}

export function useBrowserErrors() {
	useEffect(() => {
		function onError(event: ErrorEvent) {
			reportBrowserError("error", event.error, event.message);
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
