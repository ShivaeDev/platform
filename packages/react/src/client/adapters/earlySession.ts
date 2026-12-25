import { openEarlySocket } from "@shivaedev/contract/adapters/earlySocket.ts";
import { preferenceHeaders } from "@shivaedev/identity/client/preferencesPlugin.ts";
import { SESSION_KEY } from "@shivaedev/identity/client/sessionKey.ts";

const SESSION = "/api/auth/get-session";

// The page's head script and the app are two bundles, so the answer passes between them on the page itself.
const EarlySession = Symbol.for("@shivaedev/react/EarlySession");
const page: typeof globalThis & { [EarlySession]?: Promise<Response> | undefined } = globalThis;

// `@shivaedev/build` puts this into the page's head on its own. The browser then asks who is there, and connects a signed-in person, while it still
// loads the app's scripts. Somebody it remembers sees her stored page before any answer, so it leaves the processor to that.
export function startEarly(): void {
	if (localStorage.getItem(SESSION_KEY) !== null) {
		return;
	}
	const answer = fetch(new URL(SESSION, location.origin), { credentials: "include", headers: preferenceHeaders() });
	page[EarlySession] = answer;
	answer
		.then(async (response) => {
			if (response.ok && (await response.clone().json()) !== null) {
				openEarlySocket();
			}
		})
		.catch(() => undefined);
}

export const sessionFetch: typeof globalThis.fetch = (input, init) => {
	const early = page[EarlySession];
	if (early === undefined || new URL(input instanceof Request ? input.url : input).pathname !== SESSION) {
		return fetch(input, init);
	}
	page[EarlySession] = undefined;
	return early.catch(() => fetch(input, init));
};
