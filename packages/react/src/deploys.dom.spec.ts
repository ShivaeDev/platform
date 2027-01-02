import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { drawnBy } from "#test/notes/drawnBy.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens, opensTheInstalledApp, pagesFailWith } from "#test/notes/traits.ts";

const hasMilk = has("alice", note("Buy milk"));
const READY = [...(drawnBy === "react" ? ["New version"] : []), "A new version is ready.", "Reload"];
const OLD = "This page is out of date. Reload it to go on.";

notesApp.it(
	"a page that is open while the app is deployed says that a new version is ready, keeps what she typed, and is the new one once she presses Reload",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* alice.types("New note", "Call mum");
		yield* theServer.deploys("first");
		yield* outcomes([["a deployment that changed nothing on the page", () => alice.notices(), []]]);

		yield* theServer.deploys("second");
		yield* outcomes([
			["notice", () => alice.noticesInFull(), [READY]],
			["typed", () => alice.field("New note"), "Call mum"],
			["list", () => alice.list(), ["Buy milk in Home"]],
		]);

		yield* alice.presses("Reload");
		yield* outcomes([["notice after the reload", () => alice.notices(), []]]);
	},
);

notesApp.it(
	"the new version waits while a deletion has no answer, and once she dismisses the notice it comes back only for the next version",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.deploys("second");
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Buy milk");
		yield* outcomes([["while the deletion runs", () => alice.noticeButtons(), []]]);

		yield* theServer.letsGo("remove");
		yield* outcomes([["once it is answered", () => alice.noticeButtons(), ["Reload", "Undo Buy milk"]]]);

		yield* alice.waits("1 minute");
		yield* alice.dismisses("A new version is ready.");
		yield* alice.losesTheConnection();
		yield* alice.getsBackOnline();
		yield* outcomes([["the same version again", () => alice.notices(), []]]);

		yield* theServer.deploys("third");
		yield* outcomes([["the next version", () => alice.noticesInFull(), [READY]]]);
	},
);

notesApp.it(
	"on a page from before a deployment, a deletion and a note that the new version no longer answers say that the page is out of date, with Reload in place of Try again",
	[pagesFailWith("Something went wrong. Try again."), hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.deploys("second", ["notes.get", "notes.remove"]);

		yield* alice.presses("Delete Buy milk");
		yield* outcomes([["notices", () => alice.noticesInFull(), [READY, [OLD, "Reload"]]]]);

		yield* alice.follows("Buy milk");
		yield* outcomes([["note", () => alice.failureScreen(), { heading: "Note", says: `${OLD} Reload` }]]);
	},
);

notesApp.it(
	"the app on her phone says nothing of a deployment, because its page comes from the phone",
	[hasMilk, opensTheInstalledApp("alice")],
	function* ({ alice, theServer }) {
		yield* theServer.deploys("second");

		yield* outcomes([
			["notices", () => alice.notices(), []],
			["list", () => alice.list(), ["Buy milk in Home"]],
		]);
	},
);
