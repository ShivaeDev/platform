import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { Combobox } from "#Combobox.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { api } from "#test/uses/api.ts";
import { usesStory } from "#test/usesStory.ts";

const { draws, it } = drawnStory;
const TREES = [
	["a", "Ash"],
	["b", "Birch"],
	["c", "Cedar"],
] as const;
const drawn = draws((h) => Combobox(h, "Trees", TREES, { runs: (slugs) => send(api.descriptors.reorder, { slugs }), value: ["a", "b"] }));

usesStory.it("several are picked and taken away one by one, and one that is gone stays until then", [], function* (page) {
	expect(page.chips()).toStrictEqual(["Item 3", "lost"]);
	yield* page.types("Where it comes from", "item-7");
	yield* page.typesKey("Enter");
	expect([page.chips(), page.value({ label: "Where it comes from" })]).toStrictEqual([["Item 3", "lost", "Item 7"], ""]);
	yield* page.typesKey("Escape");
	expect(page.chips()).toStrictEqual(["Item 3", "lost", "Item 7"]);
	yield* page.presses("Remove lost");
	expect(page.chips()).toStrictEqual(["Item 3", "Item 7"]);
});

usesStory.it("a screen reader hears what is chosen, and what Enter chose or took away", [], function* (page) {
	expect(page.described("Where it comes from")).toStrictEqual(["Chosen: Item 3, lost. The lines or things in the game that opened it"]);
	yield* page.types("Where it comes from", "item-7");
	yield* page.typesKey("Enter");
	expect(page.statuses()).toStrictEqual(["Item 7, chosen"]);
	yield* page.types("Where it comes from", "item-3");
	yield* page.typesKey("Enter");
	expect(page.statuses()).toStrictEqual(["Item 3, removed"]);
});

it("who holds Backspace to erase a word keeps the chips before it, and the next press takes one", [drawn], function* (page) {
	yield* page.types("Trees", "x");
	yield* page.holdsBackspace("Trees", 3);
	expect(page.chips()).toStrictEqual(["Ash", "Birch"]);
	yield* page.typesKey("Backspace");
	expect(page.chips()).toStrictEqual(["Ash"]);
});

it("two chips taken away while the first is saved are both gone, also for the server", [drawn], function* (page) {
	page.serverHolds();
	yield* page.presses("Remove Ash");
	yield* page.presses("Remove Birch");
	yield* page.serverAnswers();
	expect([page.chips(), page.calls().map(([, input]) => input)]).toStrictEqual([[], [{ slugs: ["b"] }, { slugs: [] }]]);
});

it("the list stays open for the next pick by finger", [drawn], function* (page) {
	yield* page.presses("Trees");
	yield* page.tapsOption("Cedar");
	expect([page.chips(), page.focused(), page.options().length]).toStrictEqual([["Ash", "Birch", "Cedar"], "Trees", 3]);
});
