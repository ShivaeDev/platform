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

documentApp.it(
	"follows a redirected post with a get and the redirect's cookies while hiding them from the page",
	[],
	function* ({ postsThroughRedirect, finalUrl, echo, exposedSetCookie, documentCookies }) {
		yield* postsThroughRedirect("story-body");

		yield* outcomes([
			["the echoed request", () => echo(), { body: "", cookie: "first=one; second=two", header: "retained", method: "GET", path: "/echo" }],
			["the exposed set-cookie header", () => exposedSetCookie(), "none"],
			["the final address", () => finalUrl(), "https://provider.test/echo"],
			["the page's cookies", () => documentCookies(), ""],
		]);
	},
);

documentApp.it(
	"navigates through a redirect to the routed page as a browser does and leaves its response readable",
	[],
	function* ({ heading, loadsPage, location, navigation, pageBody }) {
		yield* loadsPage();

		yield* outcomes([
			["the heading", () => heading(), "Routed document"],
			["what the host is told", () => navigation(), ["text/html", "document", "navigate"]],
			["the location", () => location(), "https://provider.test/page"],
			["the response body", () => pageBody(), "<h1>Routed document</h1>"],
		]);
	},
);
