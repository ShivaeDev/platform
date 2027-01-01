import { expect } from "vitest";
import { NotFound, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

const down = new ServiceUnavailable({ message: "Down." });

uses.it("Undo that fails after she has closed its notice is told all the same", [opens("/fault/rows")], function* ({ ada, theServer }) {
	yield* ada.presses("Drop b");
	yield* theServer.breaks("notes.write", new NotFound({ message: "Too late." }));
	yield* theServer.holds("notes.write");
	yield* ada.pressesOnly("Undo");
	yield* ada.pressesOnly("Dismiss");
	yield* theServer.letsGo("notes.write");
	expect(yield* ada.finds("Too late.")).toStrictEqual(["Too late."]);
});

uses.it("what she picked last is sent when the pick before it fails", [opens("/sound")], function* ({ ada, theServer }) {
	yield* theServer.breaks(`sound.set {"picked":"quiet"}`, new NotFound({ message: "No quiet today." }));
	yield* theServer.holds("sound.set");
	yield* ada.ticksOnly("Quiet");
	yield* ada.ticksOnly("Loud");
	yield* theServer.letsGo("sound.set");
	expect(db.sound).toBe("loud");
});

uses.it("a second try does not tick what she had unticked again in the tunnel", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", down);
	yield* theServer.holds("shopping.tick");
	yield* ada.ticksOnly("Milk");
	yield* ada.ticksOnly("Milk");
	yield* theServer.letsGo("shopping.tick");
	yield* theServer.works("shopping.tick");
	yield* ada.presses("Try again");
	yield* outcomes([
		["last sent", (yield* theServer.got("shopping.tick")).at(-1), { id: "milk", inBasket: false }],
		["stored", db.entries.find(({ name }) => name === "Milk"), expect.objectContaining({ inBasket: false })],
	]);
});

uses.it(
	"no second try brings back the stars she had before, though that answer failed last",
	[opens("/attempts/stars")],
	function* ({ ada, theServer }) {
		const three = yield* theServer.delaysNext("notes.write");
		yield* theServer.breaks(`notes.write {"id":"a","words":"1"}`, down);
		yield* ada.pressesOnly("1 stars");
		yield* ada.pressesOnly("3 stars");
		yield* ada.looksAgain();
		yield* three;
		yield* ada.settles();
		yield* outcomes([
			["stored", db.notes[0], { id: "a", words: "3" }],
			["on the screen", () => ada.finds("Try again"), []],
		]);
	},
);

uses.it(
	"a second try sends both ticks also after she closed the notice while the last try ran",
	[opens("/shopping")],
	function* ({ ada, theServer }) {
		yield* theServer.breaks("shopping.tick", down);
		yield* ada.ticks("Milk");
		yield* ada.ticks("Rice");
		yield* theServer.holds("shopping.tick");
		yield* ada.pressesOnly("Try again");
		yield* ada.pressesOnly("Dismiss");
		yield* theServer.letsGo("shopping.tick");
		yield* theServer.works("shopping.tick");
		yield* ada.presses("Try again");
		expect(db.entries.map(({ inBasket }) => inBasket)).toStrictEqual([true, true]);
	},
);

uses.it("why Rice came back stays to be read when Milk is removed", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks(`shopping.remove {"id":"rice"}`, new NotFound({ message: "Bob needs the rice." }));
	yield* ada.presses("Remove Rice");
	yield* ada.presses("Remove Milk");
	yield* ada.waits("1 second");
	expect(yield* ada.finds("Bob needs the rice.")).toStrictEqual(["Bob needs the rice."]);
});

uses.it("the next person hears nothing of what Ada had sent", [opens("/shopping")], function* ({ ada, theServer }) {
	yield* theServer.breaks("shopping.tick", down);
	yield* ada.ticks("Milk");
	yield* theServer.works("shopping.tick");
	yield* theServer.holds("shopping.tick");
	yield* ada.pressesOnly("Try again");
	yield* ada.becomes("Bob");
	yield* theServer.letsGo("shopping.tick");
	yield* ada.waits("1 second");
	expect(yield* ada.finds("Try again", "Down.")).toStrictEqual([]);
});

uses.it("a refusal below a switch goes once the switch is where she wanted it", [opens("/repositories")], function* ({ ada, theServer }) {
	yield* theServer.breaks("repositories.switchOn", new NotFound({ message: "GitHub does not answer." }));
	yield* ada.ticks("tally");
	expect(yield* ada.finds("GitHub does not answer.")).toStrictEqual(["GitHub does not answer."]);
	yield* theServer.changes(() => {
		db.repositories = db.repositories.map((each) => ({ ...each, enabled: true }));
	});
	expect(yield* ada.finds("GitHub does not answer.")).toStrictEqual([]);
});
