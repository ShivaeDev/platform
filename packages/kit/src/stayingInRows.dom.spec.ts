import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { Choices } from "#Choices.ts";
import { Combobox } from "#Combobox.ts";
import { Details } from "#Details.ts";
import { Select } from "#Select.ts";
import { SortableList } from "#SortableList.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { rates } from "#test/rates.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";

const { draws, it } = drawnStory;
const SIZES = [
	["l", "Large"],
	["s", "Small"],
] as const;
const RATINGS = [
	[null, "Not yet"],
	["l", "Large"],
] as const;
const meals = draws((h, has) =>
	SortableList(
		h,
		"Meals",
		[...(has("a guest adds tea") ? ["Tea"] : []), "Soup", "Stew", "Cake"],
		{ id: String, name: String, runs: (slugs) => send(api.descriptors.reorder, { slugs }) },
		() => [Combobox(h, "Size", SIZES, { onPick: says, value: "l" }), h.div.children(Details(h, "Notes").children(h.p("Slowly")))],
	),
);

it("the notes that somebody opened in a row go along when the row is moved", [meals], function* (page) {
	page.serverHolds();
	yield* page.presses("Notes", 1);
	yield* page.presses("Move Stew");
	yield* page.typesKey("Home");
	yield* page.presses("Move Stew");
	expect([page.rows("Meals"), page.exists("li:first-child details[open]")]).toStrictEqual([["Stew", "Soup", "Cake"], true]);
});

it("what somebody types in a row stays when a row comes above it", [meals], function* (page) {
	yield* page.presses("Size", 1);
	yield* page.composes("sma");
	yield* page.happens("a guest adds tea");
	expect([page.focusedPlace("Size"), page.options()]).toStrictEqual([2, ["Small"]]);
});

const ROWS = ["a", "b", "c"];

it(
	"who picks the first time in a bar goes on with the keyboard from there",
	[draws((h, has) => ROWS.map((row) => h.p.key(row).children(Choices(h, "Size", RATINGS, rates(row, has(row))))))],
	function* (page) {
		yield* page.presses("Large", 1);
		expect([page.told(), page.focusedPlace("Large")]).toStrictEqual(["b", 1]);
	},
);

it(
	"who picks the first time in a list that opens goes on with the keyboard from there",
	[draws((h, has) => ROWS.map((row) => h.p.key(row).children(Select(h, "Size", RATINGS, rates(row, has(row))))))],
	function* (page) {
		yield* page.picksIn("Size", "Large", 1);
		expect([page.told(), page.focusedPlace("Size")]).toStrictEqual(["b", 1]);
	},
);

it(
	"who picks the first time in a field to type in goes on with the keyboard from there",
	[draws((h, has) => ROWS.map((row) => h.p.key(row).children(Combobox(h, "Size", RATINGS, rates(row, has(row))))))],
	function* (page) {
		yield* page.presses("Size", 1);
		yield* page.typesKey("ArrowDown");
		yield* page.typesKey("ArrowDown");
		yield* page.typesKey("Enter");
		expect([page.told(), page.focusedPlace("Size")]).toStrictEqual(["b", 1]);
	},
);
