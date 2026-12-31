import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import type { BundledPage } from "#test/notes/bundleVerbs.ts";
import { notesApp } from "#test/notes/story.ts";

const NO_SESSION = "failed with unauthorized: Sign in to continue";

const OUTSIDE =
	"died with This client does not know its host, because it runs outside a page.\nhelp: Pass url or protocol to makeClient, or name the host with nameHost from @shivaedev/contract/namedHost.ts before the client is first used.";

const pages: readonly (readonly [string, BundledPage, string])[] = [
	["made before its host was named, connects there with the host's credential", { hostCredential: "olivia" }, "olivia: "],
	["with a bearerToken of its own, presents that one", { bearerToken: "alice", hostCredential: "olivia" }, "alice: "],
	["whose own url is on the named host, presents the host's credential", { hostCredential: "olivia", url: "this host" }, "olivia: "],
	[
		"whose own url is on another host than the named one, never presents the named host's",
		{ hostCredential: "olivia", named: "another host", url: "this host" },
		NO_SESSION,
	],
	["of a host named without sessions, presents no credential", { hostCredential: "no sessions" }, NO_SESSION],
];

notesApp.it("a page in an app bundle reaches the host and the credential that makeClient and nameHost give it", [], function* ({ aBundledPage }) {
	yield* outcomes([
		...pages.map(([page, given, journal]) => [`a client ${page}`, () => aBundledPage.journalIn(given), journal] as const),
		["a client's own Effect client, on the named host", () => aBundledPage.journalOverEffectClient(), "olivia: "],
		["a page's client that names no URL, on /rpc beside the page", () => aBundledPage.journalBeside("/journal/today"), "olivia: "],
	]);
});

notesApp.it(
	"outside a page, the first use of a client without url, protocol or a named host says how to give it one",
	[],
	function* ({ aBundledPage }) {
		yield* outcomes([
			["its query", () => aBundledPage.firstUseOutsidePage("query"), OUTSIDE],
			["its Effect client", () => aBundledPage.firstUseOutsidePage("Effect client"), OUTSIDE],
		]);
	},
);

// Node's own WebSocket sends no cookie, so only the early connection can be olivia's.
notesApp.it(
	"a client takes over the connection that the page opened before the app's code ran, and opens its own when that one is lost",
	[],
	function* ({ aBundledPage }) {
		yield* outcomes([
			["a connection still open", () => aBundledPage.journalAfterEarlyConnection("still open"), "olivia: "],
			["a lost one", () => aBundledPage.journalAfterEarlyConnection("lost"), NO_SESSION],
		]);
	},
);
