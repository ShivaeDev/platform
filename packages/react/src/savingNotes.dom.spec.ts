import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const milkIsOpen = notesApp.traits(has("alice", note("Buy milk", "1 litre"), note("Call mum")), opens("alice", "/notes/1"));

notesApp.it("a save shows alice the note as the server stored it, and a reload finds it", [milkIsOpen], function* ({ alice }) {
	yield* alice.types("Title", "  buy oat milk ");
	expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "  buy oat milk " });

	yield* alice.presses("Save");

	const stored = { status: "All changes saved", text: "1 litre", title: "Buy oat milk" };
	expect(yield* alice.editor()).toStrictEqual(stored);
	yield* alice.reloads();
	expect(yield* alice.editor()).toStrictEqual(stored);
});

notesApp.it(
	"what she types while a save is on its way stays, and her next save goes out on top of the first",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("save");
		yield* alice.types("Title", "buy oat milk");
		yield* alice.presses("Save");
		yield* alice.types("Text", "2 litres");
		expect(yield* alice.editor()).toStrictEqual({ status: "One moment…", text: "2 litres", title: "buy oat milk" });

		yield* theServer.letsGo("save");
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy oat milk" });

		yield* alice.presses("Save");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "All changes saved", text: "2 litres", title: "Buy oat milk" }],
			["notices", () => alice.notices(), []],
		]);
	},
);

onlyInReact("the page hears of each save what she typed and what the server made of it", [milkIsOpen], function* ({ alice }) {
	yield* alice.types("Title", "buy oat milk");
	yield* alice.presses("Save");
	yield* alice.types("Text", "2 litres");
	yield* alice.presses("Save");
	expect(yield* alice.region("Saved since you came")).toBe("buy oat milk as Buy oat milk, 1 litre; Buy oat milk as Buy oat milk, 2 litres");
});

notesApp.it("pressing Save twice saves once", [milkIsOpen], function* ({ alice, theServer }) {
	yield* theServer.holdsNext("save", "after it is stored");
	yield* alice.types("Title", "Buy oat milk");
	yield* alice.presses("Save");
	yield* alice.presses("Save");

	yield* theServer.letsGo("save");

	yield* outcomes([
		["editor", () => alice.editor(), { status: "All changes saved", text: "1 litre", title: "Buy oat milk" }],
		["notices", () => alice.notices(), []],
		["saves that reached the server", () => theServer.timesAsked("save"), 1],
	]);
});

notesApp.it("a refused title puts her in the field, which says why until she types another one, which saves", [milkIsOpen], function* ({ alice }) {
	yield* alice.types("Title", "Call mum");
	yield* alice.presses("Save");
	yield* outcomes([
		["focus", () => alice.focus(), "Title"],
		["notices", () => alice.notices(), []],
		["title error", () => alice.error("Title"), "You already have a note called Call mum."],
	]);

	yield* alice.types("Title", "Call dad");
	expect(yield* alice.error("Title")).toBe("");

	yield* alice.presses("Save");
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Call dad" });
});

notesApp.it(
	"a save that fails says so and keeps what she typed, and a second try saves it and takes the notice away",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("save");
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.presses("Save");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" }],
			["notices", () => alice.notices(), ["Your notes are out of reach. Try again in a minute."]],
		]);

		yield* theServer.answersAgain();
		yield* alice.presses("Save");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "All changes saved", text: "1 litre", title: "Buy oat milk" }],
			["notices", () => alice.notices(), []],
		]);
	},
);

notesApp.it("the next note opens with its own text and nothing unsaved", [milkIsOpen], function* ({ alice }) {
	yield* alice.types("Title", "Buy oat milk");

	yield* alice.follows("Next note");

	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "", title: "Call mum" });
});

notesApp.it(
	"a change from her phone fills the field she left alone and keeps the one she is typing in",
	[milkIsOpen],
	function* ({ alice, alicesPhone }) {
		yield* alice.types("Title", "Buy oat milk");

		yield* alicesPhone.saves(1, { text: "2 litres", title: "Buy soy milk" });
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "2 litres", title: "Buy oat milk" });
	},
);

onlyInReact("Discard changes goes back to what her phone saved meanwhile", [milkIsOpen], function* ({ alice, alicesPhone }) {
	yield* alice.types("Title", "Buy oat milk");
	yield* alicesPhone.saves(1, { title: "Buy soy milk" });
	yield* alice.presses("Discard changes");
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy soy milk" });
});

onlyInReact(
	"what she typed about one row of a list stays with that row, takes her phone's change to the rest of it, and saves into it alone",
	[has("alice", note("Buy milk", "1 litre"), note("Water the plants", "Twice a week")), opens("alice", "/")],
	function* ({ alice, alicesPhone }) {
		yield* alice.presses("Edit Buy milk");
		yield* alice.types("Title", "Buy oat milk");
		yield* alicesPhone.saves(1, { text: "2 litres" });
		yield* outcomes([
			["title of the milk", () => alice.field("Title"), "Buy oat milk"],
			["text of the milk", () => alice.field("Text"), "2 litres"],
		]);

		yield* alice.presses("Edit Water the plants");
		yield* outcomes([
			["title of the plants", () => alice.field("Title"), "Water the plants"],
			["text of the plants", () => alice.field("Text"), "Twice a week"],
			["notices at the plants", () => alice.notices(), []],
		]);

		yield* alice.presses("Edit Buy milk");
		yield* outcomes([
			["title of the milk, once she is back", () => alice.field("Title"), "Buy oat milk"],
			["says that it is from before", () => alice.isShownHerTextFromBefore(), true],
		]);

		yield* alice.presses("Save");
		expect(yield* alice.list()).toStrictEqual(["Buy oat milk in Home", "Water the plants in Home"]);
	},
);

notesApp.it(
	"a save answered only after her phone changed the note again leaves the phone's change on her screen",
	[milkIsOpen],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.holdsNext("save", "after it is stored");
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.presses("Save");
		yield* alicesPhone.saves(1, { title: "Buy soy milk" });

		yield* theServer.letsGo("save");

		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy soy milk" });
	},
);

notesApp.it(
	"a save answered before the note is read again shows the saved title at once, and what her phone changed since when the read comes",
	[milkIsOpen],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.holdsNext("read");
		yield* alice.types("Title", "buy oat milk");
		yield* alice.presses("Save");
		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy oat milk" });

		yield* alicesPhone.saves(1, { text: "2 litres" });
		yield* theServer.letsGo("read");

		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "2 litres", title: "Buy oat milk" });
	},
);

notesApp.it(
	"a save over a change from her phone that her screen has not shown yet is refused, keeps what she typed, and goes through once it has",
	[milkIsOpen],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.holdsNext("read");
		yield* alice.types("Title", "Buy oat milk");
		yield* alicesPhone.saves(1, { text: "2 litres" });
		yield* alice.presses("Save");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" }],
			["notices", () => alice.notices(), ["This note changed on another device. Look at it again before you save."]],
		]);

		yield* theServer.letsGo("read");
		yield* alice.presses("Save");

		yield* outcomes([
			["editor", () => alice.editor(), { status: "All changes saved", text: "2 litres", title: "Buy oat milk" }],
			["notices", () => alice.notices(), []],
		]);
	},
);

notesApp.it("a save she walks away from is stored", [milkIsOpen], function* ({ alice, theServer }) {
	yield* theServer.holdsNext("save");
	yield* alice.types("Title", "Buy oat milk");
	yield* alice.presses("Save");
	yield* alice.follows("Next note");
	yield* alice.lingers();

	yield* theServer.letsGo("save");

	yield* alice.opensTab("/notes/1");
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy oat milk" });
});

notesApp.it(
	"a save refused after she walked away says why on the page she is on, and keeps what she typed",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("save");
		yield* alice.types("Title", "Call mum");
		yield* alice.presses("Save");
		yield* alice.follows("All notes");
		yield* alice.lingers();

		yield* theServer.letsGo("save");
		expect(yield* alice.notices()).toStrictEqual(["You already have a note called Call mum."]);

		yield* alice.follows("Buy milk");
		expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "Call mum" });
	},
);

notesApp.it("a button she pressed before she walked away does its work and says so", [milkIsOpen], function* ({ alice, theServer }) {
	yield* theServer.holdsNext("save");
	yield* alice.presses("Clear text");
	yield* alice.follows("All notes");
	yield* alice.lingers();

	yield* theServer.letsGo("save");
	expect(yield* alice.notices()).toStrictEqual(["Cleared the text of Buy milk"]);

	yield* alice.follows("Buy milk");
	expect(yield* alice.field("Text")).toBe("");
});
