import { expect } from "vitest";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { NoteLocked } from "#test/uses/host/refusals.ts";
import { opens, uses } from "#test/uses/story.ts";

const down = new ServiceUnavailable({ message: "Down." });

uses.it("a tick that did not get through has Try again in the corner, and that ticks it", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", new ServiceUnavailable({ message: "Down" }));
	yield* ada.ticks("Milk");
	yield* outcomes([
		["Milk is ticked", () => ada.isTicked("Milk"), false],
		["on the screen", () => ada.finds("Bob\nDown\nTry again", "Ada\nDown"), ["Bob\nDown\nTry again"]],
	]);
	yield* theServer.works("shopping.tick");
	yield* ada.presses("Try again");
	yield* outcomes([
		["stored", db.entries[0]?.inBasket, true],
		["Milk is ticked", () => ada.isTicked("Milk"), true],
	]);
});

uses.it("an Undo that is refused says why in its notice", [opens("/water")], function* ({ ada, theServer }) {
	yield* ada.presses("Open Steel");
	yield* theServer.breaks("water.changeBottle", new NotFound({ message: "Steel is gone." }));
	yield* ada.presses("Undo");
	expect(yield* ada.finds("Steel is gone.", "Undone.")).toStrictEqual(["Steel is gone."]);
});

uses.it("Undo that the app refuses still says why a minute later, and is offered again", [opens("/fault/rows")], function* ({ ada, theServer }) {
	yield* ada.presses("Drop b");
	yield* theServer.breaks("notes.write", new NoteLocked({ by: "Bob" }));
	yield* ada.presses("Undo");
	yield* ada.waits("1 minute");
	expect(yield* ada.sees()).toContain("Dropped b\nBob has locked it.");
	yield* theServer.works("notes.write");
	yield* ada.presses("Undo");
	yield* ada.waits("1 second");
	expect(yield* ada.finds("Dropped b", "Back.")).toStrictEqual(["Back."]);
});

uses.it("Undo that fails once she has rated anew takes its notice along", [opens("/attempts/stars")], function* ({ ada, theServer }) {
	yield* ada.presses("3 stars");
	yield* theServer.holds("notes.write");
	yield* ada.pressesOnly("Undo 3");
	yield* ada.pressesOnly("1 stars");
	yield* theServer.breaks(`notes.write {"id":"a","words":"none"}`, down);
	yield* theServer.letsGo("notes.write");
	yield* ada.waits("1 second");
	expect(yield* ada.finds("Rated 3", "Down.", "Rated 1")).toStrictEqual(["Rated 1"]);
});

uses.it("a refused Undo goes once she has rated anew, which it would take back", [opens("/attempts/stars")], function* ({ ada, theServer }) {
	yield* ada.presses("3 stars");
	yield* theServer.breaks("notes.write", down);
	yield* ada.presses("Undo 3");
	yield* theServer.works("notes.write");
	yield* ada.presses("1 stars");
	yield* ada.waits("1 second");
	expect(yield* ada.finds("Rated 3", "Down.", "Rated 1")).toStrictEqual(["Rated 1"]);
});

uses.it("a second try that is refused leaves one notice, with the new reason", [opens("/fault/rows")], function* ({ ada, theServer }) {
	yield* theServer.breaks("notes.write", down);
	yield* ada.presses("a one");
	yield* theServer.breaks("notes.write", new NotFound({ message: "Gone." }));
	yield* ada.presses("Try again");
	yield* ada.waits("1 second");
	expect(yield* ada.finds("Gone.", "Down.", "Try again")).toStrictEqual(["Gone."]);
});

uses.it("two that were not sent share one notice", [opens("/fault/rows")], function* ({ ada, theServer }) {
	yield* theServer.breaks("notes.write", down);
	yield* ada.presses("a one");
	yield* ada.presses("b two");
	expect(yield* ada.finds("Try again")).toStrictEqual(["Try again"]);
});

uses.it("nobody hears that a card could not be marked as seen", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("items.markSeen", new NotFound({ message: "No such film." }));
	yield* theServer.changes(() => {
		db.matches = [{ id: "up", title: "Up" }];
	});
	yield* ada.presses("Show");
	yield* outcomes([
		["sent", () => theServer.got("items.markSeen"), [{ itemId: "alien" }]],
		["on the screen", () => ada.finds("No such film."), []],
	]);
});

uses.it("a failure is told once, in the row, and in the corner once the row is gone", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", new NotFound({ message: "Milk is gone." }));
	yield* ada.ticks("Milk");
	expect(yield* ada.finds("Milk is gone.")).toStrictEqual(["Milk is gone."]);
	yield* theServer.holds("shopping.tick");
	yield* ada.ticksOnly("Milk");
	yield* theServer.changes(() => {
		db.entries = db.entries.filter(({ id }) => id !== "milk");
	});
	yield* theServer.letsGo("shopping.tick");
	expect(yield* ada.finds("Remove Milk", "Milk is gone.\nDismiss")).toStrictEqual(["Milk is gone.\nDismiss"]);
});

uses.it(
	"whoever came second reads why in the corner, when the row goes right after the refusal",
	[opens("/shopping")],
	function* ({ ada, theServer }) {
		yield* theServer.breaks("shopping.tick", new NotFound({ message: "Bob has it." }));
		yield* ada.ticks("Milk");
		yield* theServer.changes(() => {
			db.entries = db.entries.filter(({ id }) => id !== "milk");
		});
		expect(yield* ada.finds("Remove Milk", "Bob has it.\nDismiss")).toStrictEqual(["Bob has it.\nDismiss"]);
	},
);

uses.it("a refusal that stood long enough to be read does not come again when its row goes", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", new NotFound({ message: "Bob has it." }));
	yield* ada.ticks("Milk");
	yield* ada.waits("4 seconds");
	yield* theServer.changes(() => {
		db.entries = db.entries.filter(({ id }) => id !== "milk");
	});
	expect(yield* ada.finds("Remove Milk", "Bob has it.")).toStrictEqual([]);
});

uses.it("a refusal is over once the same press works, also when that takes the row away", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.remove", new NotFound({ message: "Not now." }));
	yield* ada.presses("Remove Milk");
	yield* theServer.works("shopping.remove");
	yield* ada.presses("Remove Milk");
	expect(yield* ada.finds("Remove Milk", "Not now.")).toStrictEqual([]);
});

uses.it("words from outside stay words: a failure and a notice draw no markup", [opens("/shopping")], function* ({ ada, theServer }) {
	const evil = '<img src=x onerror="alert(1)"><b>bold</b>';
	yield* theServer.breaks("shopping.remove", new NotFound({ message: evil }));
	yield* ada.presses("Remove Rice");
	expect(yield* ada.sees()).toContain(evil);
	yield* theServer.changes(() => {
		db.matches = [{ id: "up", title: evil }];
	});
	expect(yield* ada.sees()).toContain(`You both said yes to “${evil}”.`);
});

uses.it("Undo puts the bottle back", [opens("/water")], function* ({ ada }) {
	yield* ada.presses("Open Steel");
	expect(yield* ada.sees()).toContain("Opened Steel");
	yield* ada.presses("Undo");
	yield* outcomes([
		["stored", db.bottles[0]?.openedAt, null],
		["on the screen", () => ada.finds("Undone."), ["Undone."]],
	]);
});

uses.it("Undo still works once three matches have come after it", [opens("/fault/rows")], function* ({ ada, theServer }) {
	yield* ada.presses("Drop b");
	yield* theServer.changes(() => {
		db.matches = ["Up", "Heat", "Alien"].map((title) => ({ id: title, title }));
	});
	expect(yield* ada.finds("“Up”", "“Heat”", "“Alien”")).toStrictEqual(["“Up”", "“Heat”", "“Alien”"]);
	yield* ada.presses("Undo");
	expect(yield* ada.sees()).toContain("Back.");
});

uses.it("a match that is taken back takes its notice along, and Show leads there", [opens("/shopping")], function* ({ ada, theServer }) {
	const up = { id: "up", title: "Up" };
	yield* theServer.changes(() => {
		db.matches = [up];
	});
	expect(yield* ada.sees()).toContain("You both said yes");
	yield* theServer.changes(() => {
		db.matches = [];
	});
	yield* ada.waits("1 second");
	expect(yield* ada.sees()).not.toContain("You both said yes");
	yield* theServer.changes(() => {
		db.matches = [up];
	});
	yield* ada.presses("Show");
	expect(yield* ada.at()).toBe("/swipe");
	yield* ada.waits("1 second");
	expect(yield* ada.sees()).not.toContain("You both said yes");
});

uses.it(
	"her phone taps once for everything that worked, also for the same words again, and neither for a refusal nor for news",
	[opens("/fault/rows")],
	function* ({ ada, theApp, theServer }) {
		yield* theApp.countsTaps();
		yield* ada.presses("a one");
		yield* ada.presses("a one");
		const worked = yield* theApp.countsTaps();
		yield* theServer.breaks("notes.write", down);
		yield* ada.presses("a two");
		const refused = yield* theApp.countsTaps();
		yield* ada.goes("/swipe");
		yield* ada.presses("no");
		yield* ada.presses("yes");
		yield* outcomes([
			["worked", worked, 2],
			["refused", refused, 0],
			["news", () => ada.finds("You both said yes to “Heat”."), ["You both said yes to “Heat”."]],
			["taps with the news", () => theApp.countsTaps(), 0],
		]);
	},
);
