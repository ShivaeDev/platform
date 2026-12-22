import * as HttpStatus from "effect/http/HttpStatus";
import { outcomes } from "#server/outcomes.ts";
import { documentApp } from "#test/documentApp.ts";

documentApp.it(
	"sends the seeded session to the host and keeps it out of document.cookie",
	[],
	function* ({ documentCookies, hostSawCookies, seedsSession, storesPreference }) {
		yield* seedsSession();
		yield* storesPreference();

		yield* outcomes([
			["the page's cookies", () => documentCookies(), "theme=dark; preference=compact"],
			["the host's cookies", () => hostSawCookies(), "session=minted-session; theme=dark; preference=compact"],
		]);
	},
);

for (const [status, method, body] of [
	[HttpStatus.fromLiteral("Found"), "GET", ""],
	[HttpStatus.fromLiteral("TemporaryRedirect"), "POST", "story-body"],
] as const) {
	documentApp.it(
		`follows a ${status} redirect with ${method} and the redirect's cookies while hiding them from the page`,
		[],
		function* ({ postsThroughRedirect, finalUrl, echo, exposedSetCookie, documentCookies }) {
			yield* postsThroughRedirect(status, "story-body");

			yield* outcomes([
				["the echoed request", () => echo(), { body, cookie: "first=one; second=two", header: "retained", method, path: "/echo" }],
				["the exposed set-cookie header", () => exposedSetCookie(), "none"],
				["the final address", () => finalUrl(), "https://provider.test/echo"],
				["the page's cookies", () => documentCookies(), ""],
			]);
		},
	);
}

documentApp.it("navigates to the routed page and leaves its response readable", [], function* ({ heading, loadsPage, location, pageBody }) {
	yield* loadsPage();

	yield* outcomes([
		["the heading", () => heading(), "Routed document"],
		["the location", () => location(), "https://provider.test/page"],
		["the response body", () => pageBody(), "<h1>Routed document</h1>"],
	]);
});

documentApp.it("routes an XMLHttpRequest and refuses a synchronous one", [], function* ({ requestsSynchronously, xhrRequest }) {
	yield* outcomes([
		["the request", () => xhrRequest(), "GET /echo"],
		[
			"the synchronous request",
			() => requestsSynchronously(),
			"test-story refuses synchronous document requests to provider.test; use fetch instead",
		],
	]);
});
