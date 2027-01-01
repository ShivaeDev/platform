import { expect } from "vitest";
import { Button } from "#Button.ts";
import { Facts } from "#Facts.ts";
import { Figures } from "#Figures.ts";
import { ListItem } from "#ListItem.ts";
import { Timestamp } from "#Timestamp.ts";
import { drawnStory } from "#test/drawnStory.ts";

const { draws, it } = drawnStory;

it(
	"numbers and times read as the person writes them, each with its name",
	[
		draws((h) => [
			Figures(h, [
				["Notes", 1260],
				["Plan", "Yearly"],
				["Share", 0.0042],
			]),
			Facts(h, [
				["Joined", Timestamp(h, new Date("2026-10-20T12:34:56Z"))],
				["Milk", "2 bottles"],
				["Milk", "1 carton"],
			]),
		]),
	],
	function* (page) {
		yield* page.settle();
		expect(page.facts()).toStrictEqual([
			["Notes", (1260).toLocaleString()],
			["Plan", "Yearly"],
			["Share", (0.0042).toLocaleString(undefined, { maximumFractionDigits: 4 })],
			["Joined", expect.stringContaining("2026")],
			["Milk", "2 bottles"],
			["Milk", "1 carton"],
		]);
	},
);

it(
	"the same button in two rows of a list is told apart by the row that it stands in",
	[draws((h) => ["Ada", "Bob"].map((name) => ListItem(h, name).children(Button(h, "Remove"))))],
	function* (page) {
		yield* page.settle();
		expect(page.rowsWith("Remove")).toStrictEqual(["Ada", "Bob"]);
	},
);

it(
	"a row that is only read says when it was, and its button is still named by the row alone",
	[draws((h) => ListItem(h, "Milk", { hint: "Bought yesterday", value: "2 bottles" }).children(Button(h, "Bring back")))],
	function* (page) {
		yield* page.settle();
		expect(page.text()).toContain("Bought yesterday");
		expect(page.rowsWith("Bring back")).toStrictEqual(["Milk"]);
	},
);
