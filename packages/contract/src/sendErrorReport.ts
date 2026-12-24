import { Effect } from "effect";
import { hostFetch } from "#adapters/hostFetch.ts";

export interface ErrorReport {
	// Names the report as a request id names a request, so that what a person writes about the failure finds it.
	readonly id?: string | undefined;
	readonly kind: "error" | "unhandledrejection";
	readonly message: string;
	readonly stack?: string | undefined;
}

// Says whether the host took the report, refused it, or never got it.
export const sendErrorReport = Effect.fnUntraced(
	function* ({ id, kind, message, stack }: ErrorReport) {
		const body = JSON.stringify({
			id,
			kind,
			message: message.slice(0, 2048),
			stack: stack?.slice(0, 8192),
			url: window.location.href.slice(0, 2048),
		});
		return yield* hostFetch("/_platform/errors", { body, headers: { "content-type": "application/json" }, keepalive: true, method: "POST" });
	},
	Effect.map(({ ok }) => (ok ? "taken" : "refused")),
	Effect.catchTag("UnknownError", () => Effect.succeed("unsent")),
);
