import { expect } from "vitest";
import { Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { db } from "#test/uses/db.ts";
import { allowed } from "#test/uses/microphone.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it("a chosen changeset that is closed elsewhere is active no longer", [opens("/content/sword")], function* ({ ada, theServer }) {
	yield* ada.presses("No active changeset");
	yield* ada.presses("Spring", "menuitem");
	expect(yield* ada.sees()).toContain("Spring");
	yield* theServer.changes(() => {
		db.changesets = db.changesets.map((each) => ({ ...each, open: false }));
	});
	expect(yield* ada.sees()).toContain("No active changeset");
	yield* ada.presses("Delete entry");
	yield* ada.presses("Delete entry");
	expect(yield* theServer.got("changesets.create")).toStrictEqual([{ description: null }]);
});

uses.it("deleting without an active changeset makes one and leads back", [opens("/content/sword")], function* ({ ada, theServer }) {
	yield* ada.presses("Delete entry");
	yield* ada.presses("Delete entry");
	yield* outcomes([
		["sent", () => theServer.got("changesets.deleteEntry"), [{ changesetId: "c3", slug: "sword" }]],
		["the address", ada.at, "/changesets"],
	]);
});

uses.it(
	"what she deletes leads back, also when the page has lost it before the answer comes",
	[opens("/content/sword")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("changesets.deleteEntry");
		yield* ada.presses("Delete entry");
		yield* ada.pressesOnly("Delete entry");
		yield* theServer.breaks("descriptors.current", new Forbidden({ message: "Not yours." }));
		yield* theServer.changes(() => undefined);
		expect(yield* ada.sees()).not.toContain("sword");

		yield* theServer.letsGo("changesets.deleteEntry");

		yield* outcomes([["the address", ada.at, "/changesets"]]);
	},
);

uses.it("whoever went on to another page before the answer comes stays there", [opens("/content/sword")], function* ({ ada, theServer }) {
	yield* theServer.holds("changesets.deleteEntry");
	yield* ada.presses("Delete entry");
	yield* ada.pressesOnly("Delete entry");
	yield* ada.opensOnly("/front");

	yield* theServer.letsGo("changesets.deleteEntry");

	yield* outcomes([["the address", ada.at, "/front"]]);
});

uses.it("a page that leads on does so again when she comes back to it by a link", [opens("/spaces")], function* ({ ada }) {
	yield* outcomes([["the address", ada.at, "/front"]]);
	yield* ada.follows("Spaces");
	yield* outcomes([["the address again", ada.at, "/front"]]);
});

uses.it(
	"a link in a dialog leads on, although the dialog has an address to go back to",
	[opens("/front?match=Heat")],
	function* ({ ada, theServer }) {
		yield* theServer.holds("shopping.list");
		yield* ada.follows("All on the shopping list");
		yield* theServer.letsGo("shopping.list");
		yield* outcomes([["the address", ada.at, "/shopping"]]);
	},
);

uses.it("what was made opens on its own page and is said to be new", [opens("/new-day")], function* ({ ada }) {
	yield* ada.presses("Upper");
	yield* outcomes([
		["the address", ada.at, "/days/d9?new=Upper"],
		["on the screen", () => ada.finds("Upper is new. Add its first exercise."), ["Upper is new. Add its first exercise."]],
	]);
});

uses.it("one answer changes a part and is told to the page around it", [opens("/add")], function* ({ ada }) {
	yield* ada.presses("Add Up");
	expect(yield* ada.finds("Added.", "Matched Up")).toStrictEqual(["Added.", "Matched Up"]);
});

uses.it("what she says becomes text, and a refused microphone says so", [opens("/voice")], function* ({ ada }) {
	allowed.yes = false;
	yield* ada.presses("Talk");
	expect(yield* ada.sees()).toContain("The recording could not be turned into text.");
	allowed.yes = true;
	yield* ada.presses("Talk");
	yield* ada.presses("Stop");
	expect(yield* ada.valueOf("What did you eat?")).toBe("Two eggs and toast");
});
