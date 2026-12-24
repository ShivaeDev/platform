import { Effect } from "effect";
import { namedHost } from "#namedHost.ts";
import { reportCredential } from "#reportCredential.ts";

const ERRORS_PATH = "/_platform/errors";
const headers = { "content-type": "application/json" };

export interface ErrorReport {
	// Names the report as a request id names a request, so that what a person writes about the failure finds it.
	readonly id?: string | undefined;
	readonly kind: "error" | "unhandledrejection";
	readonly message: string;
	readonly stack?: string | undefined;
}

// Says whether the host took the report, refused it, or never got it. A page its host served is known by its cookie, even when it names that host.
// Any other presents the stored credential, which is for the named host alone, so it follows no redirect; fetch sends no cookie to another
// origin unless it is told to.
export const sendErrorReport = Effect.fnUntraced(
	function* ({ id, kind, message, stack }: ErrorReport) {
		const body = JSON.stringify({
			id,
			kind,
			message: message.slice(0, 2048),
			stack: stack?.slice(0, 8192),
			url: window.location.href.slice(0, 2048),
		});
		const host = namedHost();
		if (host === undefined || host.origin === window.location.origin) {
			return yield* Effect.tryPromise(() => fetch(ERRORS_PATH, { body, headers, keepalive: true, method: "POST" }));
		}
		const token = yield* reportCredential(host);
		return yield* Effect.tryPromise(() =>
			fetch(new URL(ERRORS_PATH, host.origin).href, {
				body,
				headers: token === null ? headers : { ...headers, authorization: `Bearer ${token}` },
				keepalive: true,
				method: "POST",
				redirect: "error",
			}),
		);
	},
	Effect.map(({ ok }) => (ok ? "taken" : "refused")),
	Effect.catchTag("UnknownError", () => Effect.succeed("unsent")),
);
