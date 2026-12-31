import { expect } from "vitest";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it(
	"a button that makes a new id at every drawing sends once while it is on its way",
	[opens("/attempts/fresh")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("notes.write");
		yield* ada.pressesOnly("Add");
		yield* ada.pressesOnly("Add");
		yield* theServer.letsGo("notes.write");
		expect(yield* theServer.got("notes.write")).toStrictEqual([expect.objectContaining({ words: "new" })]);
	},
);

uses.it("thirty rows removed in a second go once each, and the one that is refused says why", [opens("/shopping")], function* ({ ada, theServer }) {
	const things = Array.from({ length: 30 }, (_, at) => ({ addedBy: "Ada", id: `e${at}`, inBasket: false, name: `Thing ${at}` }));
	yield* theServer.changes(() => {
		db.entries = things;
	});
	yield* theServer.breaks(`shopping.remove {"id":"e3"}`, new NotFound({ message: "Bob needs it." }));
	yield* theServer.holds("shopping.remove");
	for (const { name } of things) {
		yield* ada.pressesOnly(`Remove ${name}`);
	}
	yield* theServer.letsGo("shopping.remove");
	yield* ada.waits("1 second");
	yield* outcomes([
		["sent", () => theServer.got("shopping.remove"), things.map(({ id }) => ({ id }))],
		["stored", db.entries.map(({ id }) => id), ["e3"]],
		["on the screen", () => ada.finds("Bob needs it."), ["Bob needs it."]],
	]);
});

uses.it("Tea that she adds twice over a slow network leaves the page standing", [opens("/adding")], function* ({ ada, theServer }) {
	yield* theServer.holds("shopping.add");
	for (const name of ["Tea", "Jam", "Tea"]) {
		yield* ada.typesOnly("Add to the list", name);
		yield* ada.looks();
		yield* ada.pressesOnly("Add");
	}
	expect(yield* ada.finds("Jam")).toStrictEqual(["Jam"]);
	yield* theServer.letsGo("shopping.add");
	yield* outcomes([
		["on the screen", () => ada.finds("Jam"), ["Jam"]],
		["sent", () => theServer.got("shopping.add"), [{ name: "Tea" }, { name: "Jam" }, { name: "Tea" }]],
	]);
});

uses.it("a function that crashes before it returns an Effect is told like any other crash", [opens("/attempts/throws")], function* ({ ada }) {
	yield* ada.presses("Remove the first");
	expect(yield* ada.finds("Remove the first", "went wrong")).toStrictEqual(["Remove the first", "went wrong"]);
});
