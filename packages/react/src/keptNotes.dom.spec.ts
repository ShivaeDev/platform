import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens } from "#test/notes/traits.ts";

const notes = has("alice", note("Buy milk"), note("Call mum"));
const appStores = notesApp.traits(notes);

notesApp.it(
	"a note she goes back to within five minutes is there at once and then as it is now",
	[notes, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.follows("All notes");
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* theServer.holdsNext("read");
		yield* alice.goesBack();
		expect(yield* alice.page()).toBe("Buy milk");
		yield* theServer.letsGo("read");
		expect(yield* alice.page()).toBe("Buy oat milk");
	},
);

notesApp.it(
	"a note she goes back to after more than five minutes loads again, and the page she came from stays until it is there",
	[notes, opens("alice", "/notes/1")],
	function* ({ alice, theServer }) {
		yield* alice.follows("All notes");
		yield* alice.waits("6 minutes");
		yield* theServer.holdsNext("read");
		yield* alice.goesBack();
		yield* outcomes([
			["opening", () => alice.region("Opening"), "Opening…"],
			["page", () => alice.page(), "Your notes"],
		]);
		yield* theServer.letsGo("read");
		yield* outcomes([
			["opening", () => alice.region("Opening"), ""],
			["page", () => alice.page(), "Buy milk"],
		]);
	},
);

notesApp.it(
	"a list the app keeps warm is up to date when she opens it, however long that takes her, without asking the server",
	[appHas("warm list"), notes, opens("alice", "/account")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.waits("10 minutes");
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* theServer.stopsAnswering("list");

		yield* alice.follows("All notes");

		expect(yield* alice.list()).toStrictEqual(["Buy oat milk in Home", "Call mum in Home"]);
	},
);

notesApp.it(
	"a page she opens again shows the notes the browser kept, and then what changed meanwhile",
	[appStores, opens("alice", "/")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.closesTheTab();
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* theServer.holdsNext("list");

		yield* alice.opensTab("/");
		expect(yield* alice.list()).toStrictEqual(["Buy milk in Home", "Call mum in Home"]);

		yield* theServer.letsGo("list");
		expect(yield* alice.list()).toStrictEqual(["Buy oat milk in Home", "Call mum in Home"]);
	},
);

notesApp.it(
	"an app that remembers her shows her notes even while its server is down",
	[appStores, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("session");
		yield* theServer.stopsAnswering("list");

		yield* alice.reloads();

		expect(yield* alice.list()).toStrictEqual(["Buy milk in Home", "Call mum in Home"]);
	},
);

notesApp.it(
	"an app she opens again without signal shows the notes it kept, also one she goes to later, and once she is back online what changed meanwhile",
	[appStores, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone }) {
		yield* alice.follows("All notes");
		yield* alice.losesTheConnection();
		yield* alice.reloads();
		expect(yield* alice.list()).toStrictEqual(["Buy milk in Home", "Call mum in Home"]);
		yield* alice.follows("Buy milk");
		expect(yield* alice.page()).toBe("Buy milk");

		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* alice.getsBackOnline();
		expect(yield* alice.page()).toBe("Buy oat milk");
	},
);

notesApp.it("what she sees is on her device a second later, and signing out takes it away", [appStores, opens("alice", "/")], function* ({ alice }) {
	yield* alice.waits("1 second");
	expect(yield* alice.notesOnTheDevice()).toStrictEqual({ alice: ["Buy milk", "Call mum"] });

	yield* alice.presses("Sign out");

	expect(yield* alice.notesOnTheDevice()).toStrictEqual({});
});

notesApp.it(
	"a browser that finds her signed out elsewhere keeps none of her notes",
	[appStores, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.endsTheSessionsOf("alice");
		yield* theServer.holdsNext("session");
		yield* alice.reloads();
		expect(yield* alice.notesOnTheDevice()).toStrictEqual({ alice: ["Buy milk", "Call mum"] });

		yield* theServer.letsGo("session");

		expect(yield* alice.notesOnTheDevice()).toStrictEqual({});
	},
);

notesApp.it(
	"the next person on the same browser finds only their own notes on it",
	[appStores, has("bob", note("Plan the party")), opens("alice", "/")],
	function* ({ bob }) {
		yield* bob.takesOverTheBrowserOf("alice");
		yield* bob.comesBack();
		yield* bob.waits("1 second");

		yield* outcomes([
			["list", () => bob.list(), ["Plan the party in Home"]],
			["on the device", () => bob.notesOnTheDevice(), { bob: ["Plan the party"] }],
		]);
	},
);

notesApp.it(
	"a note deleted on her phone leaves the browser too once she opens it there",
	[appStores, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone }) {
		yield* alice.closesTheTab();
		yield* alicesPhone.deletes(1);

		yield* alice.opensTab("/notes/1");
		yield* alice.waits("1 second");

		expect(yield* alice.notesOnTheDevice()).toStrictEqual({ alice: ["Call mum"] });
	},
);

notesApp.it(
	"notes kept by an older app that the new one cannot read load as if none were there",
	[appStores, opens("alice", "/")],
	function* ({ alice, theApp, theServer }) {
		yield* alice.closesTheTab();
		yield* theApp.changesHowNotesLook();
		yield* theServer.holdsNext("list");
		yield* alice.opensTab("/");
		expect(yield* alice.region("Opening")).toBe("Opening…");

		yield* theServer.letsGo("list");

		expect(yield* alice.list()).toStrictEqual(["Buy milk in Home", "Call mum in Home"]);
	},
);

notesApp.it(
	"the browser keeps at most 5 MB of notes, the ones she saw last",
	[has("alice", note("Diary", "today ".repeat(500_000)), note("Novel", "it was ".repeat(400_000))), opens("alice", "/notes/1")],
	function* ({ alice }) {
		yield* alice.follows("Next note");
		yield* alice.waits("1 second");

		expect(yield* alice.notesOnTheDevice()).toStrictEqual({ alice: ["Novel"] });
	},
);
