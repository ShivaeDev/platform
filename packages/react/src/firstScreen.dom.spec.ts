import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens } from "#test/notes/traits.ts";

const SPLASH = "One moment…";
const app = notesApp.traits(appHas("splash screen"), has("alice", note("Buy milk"), note("Call mum")), has("bob", note("Plan the party")));

notesApp.it(
	"the splash screen stays until everything on the first page is there, does not come back for later pages, and greets the next person again",
	[app, opens("alice", "/notes/1")],
	function* ({ alice, bob, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.reloads();
		yield* outcomes([
			["page", () => alice.page(), "Buy milk"],
			["splash", () => alice.region("Splash screen"), SPLASH],
		]);
		yield* theServer.letsGo("list");
		expect(yield* alice.region("Splash screen")).toBe("");

		yield* theServer.holdsNext("read");
		yield* alice.follows("Next note");
		expect(yield* alice.region("Splash screen")).toBe("");
		yield* theServer.letsGo("read");

		yield* alice.presses("Sign out");
		yield* theServer.holdsNext("list");
		yield* bob.signsInOn("alice");
		expect(yield* bob.region("Splash screen")).toBe(SPLASH);
		yield* theServer.letsGo("list");
		expect(yield* bob.region("Splash screen")).toBe("");
	},
);

notesApp.it(
	"a first page that reads nothing needs no splash screen, even while the app gets the list ready",
	[appHas("warm list"), app, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.reloads();
		yield* outcomes([
			["page", () => alice.page(), "Your account"],
			["splash", () => alice.region("Splash screen"), ""],
		]);
	},
);

notesApp.it(
	"a first page whose notes the browser kept needs no splash screen",
	[appHas("stored notes"), app, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.reloads();
		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
			["splash", () => alice.region("Splash screen"), ""],
		]);
	},
);
