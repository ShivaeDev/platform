import { expect } from "vitest";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

const down = new ServiceUnavailable({ message: "Down." });

uses.it("an answered card leaves, comes back when the answer is refused, and a match opens", [opens("/swipe")], function* ({ ada, theServer }) {
	expect(yield* ada.sees()).toContain("Alien");
	yield* theServer.breaks("items.respond", new NotFound({ message: "Try that again." }));
	yield* ada.presses("yes");
	expect(yield* ada.finds("Try that again.", "Alien")).toStrictEqual(["Try that again.", "Alien"]);
	yield* theServer.works("items.respond");
	yield* ada.presses("no");
	yield* ada.presses("yes");
	yield* outcomes([
		["on the screen", () => ada.finds("You both said yes to “Heat”."), ["You both said yes to “Heat”."]],
		["sent", () => theServer.got("items.markSeen"), expect.arrayContaining([{ itemId: "alien" }, { itemId: "heat" }])],
	]);
});

uses.it("the next card can be answered while the first is on its way, and a match still opens", [opens("/swipe")], function* ({ ada, theServer }) {
	yield* theServer.holds("items.respond");
	yield* ada.pressesOnly("no");
	expect(yield* ada.sees()).toContain("Heat");
	yield* ada.pressesOnly("yes");
	expect(yield* ada.sees()).toContain("Up");
	yield* theServer.letsGo("items.respond");
	yield* outcomes([
		["on the screen", () => ada.finds("You both said yes to “Heat”."), ["You both said yes to “Heat”."]],
		[
			"sent",
			() => theServer.got("items.respond"),
			[
				{ itemId: "alien", value: "no" },
				{ itemId: "heat", value: "yes" },
			],
		],
	]);
});

uses.it(
	"she goes on while an answer is sent, and the one that is refused comes back with its reason",
	[opens("/swipe")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("items.respond");
		yield* ada.pressesOnly("no");
		expect(yield* ada.sees()).toContain("Heat");
		yield* theServer.breaks("items.respond", new NotFound({ message: "Try that again." }));
		yield* theServer.letsGo("items.respond");
		expect(yield* ada.finds("Alien", "Try that again.")).toStrictEqual(["Alien", "Try that again."]);
		yield* theServer.works("items.respond");
		yield* ada.presses("no");
		yield* ada.presses("Undo");
		expect(yield* ada.finds("Alien", "You said")).toStrictEqual(["Alien"]);
	},
);

uses.it("a refused answer brings back its card and no other", [opens("/swipe")], function* ({ ada, theServer }) {
	yield* theServer.holds("items.respond");
	yield* ada.pressesOnly("no");
	yield* ada.pressesOnly("yes");
	expect(yield* ada.sees()).toContain("Up");
	yield* theServer.breaks("items.respond", new NotFound({ message: "Try that again." }));
	yield* theServer.letsGo("items.respond");
	expect(yield* ada.finds("Alien", "Try that again.")).toStrictEqual(["Alien", "Try that again."]);
});

uses.it("Undo is offered once the answer is there, so it cannot overtake it", [opens("/swipe")], function* ({ ada, theServer }) {
	const answer = yield* theServer.delaysNext("items.respond");
	yield* ada.pressesOnly("no");
	expect(yield* ada.sees()).not.toContain("Undo");
	yield* answer;
	yield* ada.settles();
	yield* ada.presses("Undo");
	yield* outcomes([
		["stored", db.deck.map(({ id }) => id), ["alien", "heat", "up"]],
		["on the screen", () => ada.finds("Alien"), ["Alien"]],
	]);
});

uses.it("once she said yes after a no that was not sent, no second try can bring the no back", [opens("/swipe")], function* ({ ada, theServer }) {
	yield* theServer.breaks("items.respond", down);
	yield* ada.presses("no");
	expect(yield* ada.sees()).toContain("Try again");
	yield* theServer.works("items.respond");
	yield* ada.presses("yes");
	yield* ada.waits("1 second");
	yield* outcomes([
		["on the screen", () => ada.finds("Try again"), []],
		[
			"sent",
			() => theServer.got("items.respond"),
			[
				{ itemId: "alien", value: "no" },
				{ itemId: "alien", value: "yes" },
			],
		],
	]);
});

uses.it("an answer that was not sent keeps its Try again while she answers the next film", [opens("/swipe")], function* ({ ada, theServer }) {
	yield* theServer.breaks(`items.respond {"itemId":"alien","value":"no"}`, down);
	yield* theServer.holds("items.respond");
	yield* ada.pressesOnly("no");
	yield* ada.pressesOnly("yes");
	yield* theServer.letsGo("items.respond");
	expect(yield* ada.finds("Down.", "Try again")).toStrictEqual(["Down.", "Try again"]);
});
