import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
import { appHas, blocksStorage, coaches, has, note, opens } from "#test/notes/traits.ts";

const hasMilk = has("alice", note("Buy milk", "1 litre"));
const bridged = appHas("drafts behind a slow bridge");

notesApp.it(
	"a closed tab gives back both the note she was changing and the one she had begun, and leaves her other note alone",
	[has("alice", note("Buy milk", "1 litre"), note("Water the plants", "Twice a week")), opens("alice", "/")],
	function* ({ alice, alicesPhone }) {
		yield* alice.types("New note", "Call mum");
		yield* alice.closesTheTab();
		yield* alice.opensTab("/notes/1");
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.closesTheTab();
		yield* alicesPhone.saves(1, { text: "2 litres" });

		yield* alice.opensTab("/notes/1");
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy oat milk" });

		yield* alice.opensTab("/notes/2");
		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "Twice a week", title: "Water the plants" });

		yield* alice.opensTab("/");
		yield* outcomes([
			["new note", () => alice.field("New note"), "Call mum"],
			["notices", () => alice.notices(), []],
		]);
	},
);

notesApp.it(
	"a note she comes back to says that it shows her text from before, and starting over shows the saved title",
	[hasMilk, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone }) {
		yield* alice.types("Title", "Buy oat milk");
		expect(yield* alice.isShownHerTextFromBefore()).toBe(false);
		yield* alice.reloads();
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" }],
			["says that it is from before", () => alice.isShownHerTextFromBefore(), true],
		]);

		yield* alice.presses("Start over");

		yield* outcomes([
			["editor", () => alice.editor(), { status: "All changes saved", text: "1 litre", title: "Buy milk" }],
			["says that it is from before, once she started over", () => alice.isShownHerTextFromBefore(), false],
			["stored", () => alice.draftsOnTheDevice(), []],
		]);

		yield* alice.types("Text", "2 litres");
		yield* alice.closesTheTab();
		yield* alicesPhone.saves(1, { text: "2 litres" });
		yield* alice.opensTab("/notes/1");

		yield* outcomes([
			["editor, once her phone has saved the same", () => alice.editor(), { status: "All changes saved", text: "2 litres", title: "Buy milk" }],
			["says that it is from before, once her phone has saved the same", () => alice.isShownHerTextFromBefore(), false],
		]);
	},
);

// A form of Effect UI keeps the text for a week also when she walks away.
onlyInReact(
	"what she typed and walked away from is gone when she comes back, in a new note and in one she was changing",
	[has("alice", note("Buy milk", "1 litre"), note("Water the plants", "Twice a week")), opens("alice", "/")],
	function* ({ alice }) {
		yield* alice.types("New note", "Call mum");
		yield* alice.follows("Buy milk");
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.follows("Next note");
		yield* alice.types("Title", "Water the cactus");
		yield* alice.follows("All notes");

		expect(yield* alice.field("New note")).toBe("");
		yield* alice.follows("Buy milk");
		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy milk" });
		yield* alice.follows("Next note");
		yield* outcomes([
			["next note", () => alice.editor(), { status: "All changes saved", text: "Twice a week", title: "Water the plants" }],
			["stored", () => alice.draftsOnTheDevice(), []],
		]);
	},
);

notesApp.it("once she saved or added what she typed, a reload does not bring it back", [hasMilk, opens("alice", "/")], function* ({ alice }) {
	yield* alice.types("New note", "Call mum");
	yield* alice.presses("Add note");
	yield* alice.reloads();
	expect(yield* alice.field("New note")).toBe("");

	yield* alice.follows("Buy milk");
	yield* alice.types("Title", "Buy oat milk");
	yield* alice.presses("Save");
	yield* alice.reloads();
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy oat milk" });
});

onlyInReact("once she discarded what she typed, a reload does not bring it back", [hasMilk, opens("alice", "/notes/1")], function* ({ alice }) {
	yield* alice.types("Text", "2 litres");
	yield* alice.presses("Discard changes");
	yield* alice.reloads();
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy milk" });
});

notesApp.it("a save that failed is still there to try again after a reload", [hasMilk, opens("alice", "/notes/1")], function* ({ alice, theServer }) {
	yield* theServer.stopsAnswering("save");
	yield* alice.types("Title", "Buy oat milk");
	yield* alice.presses("Save");

	yield* alice.reloads();

	expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" });
});

onlyInReact(
	"what alice began to write for bob is not in the same form for dora or for herself, and is there again for bob",
	[coaches("alice", "bob", "dora"), opens("alice", "/clients/bob")],
	function* ({ alice }) {
		yield* alice.types("New entry", "Run 5 km");

		yield* alice.presses("Look at dora");
		expect(yield* alice.field("New entry")).toBe("");

		yield* alice.opensTab("/diary");
		expect(yield* alice.field("New entry")).toBe("");

		yield* alice.opensTab("/clients/bob");
		expect(yield* alice.field("New entry")).toBe("Run 5 km");
	},
);

notesApp.it(
	"signing out leaves nothing of what alice typed or was told for bob, who signs in on the same browser",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, bob }) {
		yield* alice.presses("Delete Buy milk");
		yield* alice.types("New note", "Call the doctor");
		yield* outcomes([
			["notices", () => alice.notices(), ["Deleted Buy milk"]],
			["stored", () => alice.draftsOnTheDevice(), expect.arrayContaining([expect.anything()])],
		]);

		yield* alice.presses("Sign out");
		expect(yield* alice.draftsOnTheDevice()).toStrictEqual([]);

		yield* bob.signsInOn("alice");
		yield* outcomes([
			["list", () => bob.list(), []],
			["new note", () => bob.newNote(), { items: [], status: "", title: "" }],
			["notices", () => bob.notices(), []],
		]);
	},
);

notesApp.it(
	"signing out also removes what she typed before the last page load, in a form she has not opened since",
	[hasMilk, opens("alice", "/")],
	function* ({ alice }) {
		yield* alice.types("New note", "Call the doctor");
		yield* alice.closesTheTab();
		yield* alice.opensTab("/notes/1");
		expect(yield* alice.draftsOnTheDevice()).not.toStrictEqual([]);

		yield* alice.presses("Sign out");
		expect(yield* alice.draftsOnTheDevice()).toStrictEqual([]);
	},
);

notesApp.it(
	"a page that finds her session over removes what she typed and read before",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* alice.types("New note", "Call the doctor");
		yield* alice.closesTheTab();
		yield* outcomes([
			["typed", () => alice.draftsOnTheDevice(), expect.arrayContaining([expect.anything()])],
			["read", () => alice.notesOnTheDevice(), { alice: ["Buy milk"] }],
		]);
		yield* theServer.endsTheSessionsOf("alice");

		yield* alice.opensTab("/");

		yield* outcomes([
			["page", () => alice.page(), "Sign in"],
			["typed", () => alice.draftsOnTheDevice(), []],
			["read", () => alice.notesOnTheDevice(), {}],
		]);
	},
);

notesApp.it(
	"a page that opens for bob removes what alice typed on the same browser, although she never signed out",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, bob }) {
		yield* alice.types("New note", "Call the doctor");
		yield* alice.closesTheTab();
		expect(yield* alice.draftsOnTheDevice()).not.toStrictEqual([]);

		yield* bob.opensSignedInOn("alice", "/");

		yield* outcomes([
			["new note", () => bob.newNote(), { items: [], status: "", title: "" }],
			["stored", () => bob.draftsOnTheDevice(), []],
		]);
	},
);

onlyInReact(
	"her second tab follows what she types in the first, and keeps the field she changed there herself",
	[bridged, hasMilk, opens("alice", "/notes/1")],
	function* ({ alice }) {
		yield* alice.opensTab("/notes/1");
		yield* alice.switchesTab();
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.switchesTab();
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" }],
			["notices", () => alice.notices(), []],
		]);

		yield* alice.types("Title", "Buy soy milk");
		yield* alice.switchesTab();
		yield* alice.types("Title", "Buy rice milk");
		yield* alice.types("Text", "2 litres");
		yield* alice.switchesTab();
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy soy milk" });
	},
);

onlyInReact(
	"a save from one tab does not take away what she has since typed in the other",
	[bridged, hasMilk, opens("alice", "/notes/1")],
	function* ({ alice, theServer }) {
		yield* alice.opensTab("/notes/1");
		yield* theServer.holdsNext("save");
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.presses("Save");
		yield* alice.switchesTab();
		yield* alice.types("Title", "Buy soy milk");

		yield* theServer.letsGo("save");
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "Buy soy milk" });

		yield* alice.reloads();
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "Buy soy milk" });
	},
);

notesApp.it(
	"a storage that answers late gives back the rest of her draft and leaves what she has typed since",
	[bridged, hasMilk, opens("alice", "/notes/1")],
	function* ({ alice }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.types("Text", "2 litres");
		yield* alice.closesTheTab();
		yield* alice.storageStalls();
		yield* alice.opensTab("/notes/1");
		yield* alice.types("Title", "Buy soy milk");

		yield* alice.storageAnswers();
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy soy milk" });

		yield* alice.reloads();
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy soy milk" });
	},
);

notesApp.it(
	"in a browser that blocks storage she can still write, save and sign out",
	[hasMilk, blocksStorage("alice"), opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* alicesPhone.saves(1, { text: "2 litres" });
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy oat milk" });

		yield* alice.presses("Save");
		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "2 litres", title: "Buy oat milk" });

		yield* alice.presses("Sign out");
		expect(yield* alice.address()).toBe("/sign-in");
	},
);
