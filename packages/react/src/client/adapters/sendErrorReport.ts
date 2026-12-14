import { Effect } from "effect";
import { namedHost } from "@shivaedev/contract/namedHost.ts";
import { reportCredential } from "#client/reportCredential.ts";

const ERRORS_PATH = "/_platform/errors";
const headers = { "content-type": "application/json" };

// A page its host served is known by its cookie, even when it names that host. Any other presents the stored credential, which is for the named
// host alone, so it follows no redirect; fetch sends no cookie to another origin unless it is told to.
export const sendErrorReport = Effect.fnUntraced(
	function* (body: string) {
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
	(report) => Effect.ignore(report),
);
