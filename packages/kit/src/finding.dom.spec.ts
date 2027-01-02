import { expect } from "vitest";
import { Button } from "#Button.ts";
import { Combobox } from "#Combobox.ts";
import { Dialog } from "#Dialog.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { usesStory } from "#test/usesStory.ts";

const { draws, it } = drawnStory;
const SIZES = [
	["l", "Large"],
	["s", "Small"],
] as const;

usesStory.it("somebody types a part of a place and picks it with Enter", [], function* (page) {
	yield* page.presses("Time zone");
	yield* page.types("Time zone", "america york");
	expect(page.options()).toStrictEqual(["New York, America"]);
	yield* page.typesKey("Enter");
	expect([page.value({ label: "Time zone" }), page.calls()]).toStrictEqual(["New York", [["settings.timeZone", { zone: "America/New_York" }]]]);
});

usesStory.it("a place that could not be saved goes back and says so", [], function* (page) {
	page.serverFails();
	yield* page.presses("Time zone");
	yield* page.types("Time zone", "new york");
	yield* page.typesKey("Enter");
	expect([page.value({ label: "Time zone" }), page.alerts()]).toStrictEqual(["Dublin", ["Something went wrong. Try again."]]);
});

usesStory.it("an entry that is gone stays to be seen, and none takes its place", [], function* (page) {
	expect(page.value({ label: "Required item" })).toBe("gone");
	yield* page.presses("Required item");
	yield* page.types("Required item", "no item");
	yield* page.typesKey("Enter");
	expect(page.value({ label: "Required item" })).toBe("No item");
});

it("what was typed and not picked is forgotten", [draws((h) => Combobox(h, "Size", SIZES, { onPick: says, value: "l" }))], function* (page) {
	yield* page.presses("Size");
	yield* page.types("Size", "zzz");
	expect([page.options(), page.statuses()]).toStrictEqual([[], ["Nothing found"]]);
	yield* page.typesKey("Escape");
	expect([page.value({ label: "Size" }), page.told()]).toStrictEqual(["Large", ""]);
	yield* page.typesKey("Escape");
	expect([page.value({ label: "Size" }), page.told()]).toStrictEqual(["Large", ""]);
});

const PEOPLE = [
	["ada-1", "Ada", "Linz"],
	["ada-2", "Ada", "Graz"],
	["ben", "Ben", "Wels"],
] as const;

it(
	"who picked one of two people of the same name sees which one",
	[draws((h) => [Combobox(h, "From", PEOPLE, { onPick: says, value: "ada-2" }), Combobox(h, "To", PEOPLE, { onPick: says, value: "ben" })])],
	function* (page) {
		yield* page.findText("From");
		expect([page.value({ label: "From" }), page.value({ label: "To" })]).toStrictEqual(["Ada, Graz", "Ben"]);
	},
);

usesStory.it("the arrow keys start from what is chosen, which has a check mark, however far down it stands", [], function* (page) {
	page.controls("Time zone")[0]?.focus();
	yield* page.typesKey("ArrowDown");
	expect(page.options().slice(0, 2)).toStrictEqual(["Dublin, Europe ✓", "Abidjan, Africa"]);
	yield* page.typesKey("Enter");
	expect(page.value({ label: "Time zone" })).toBe("Dublin");
});

usesStory.it("a press on the field shows what is chosen, then the first fifty, and says that there are more", [], function* (page) {
	yield* page.presses("Required item");
	expect([page.options().length, page.options()[0]]).toStrictEqual([51, "gone ✓"]);
	yield* page.findText("51 of 1201. Type more to find yours.");
});

usesStory.it("who deletes what is chosen has chosen none, and can type another right away", [], function* (page) {
	yield* page.types("Required item", "");
	expect(page.value({ label: "Required item" })).toBe("");
	yield* page.typesKey("Tab");
	expect(page.value({ label: "Required item" })).toBe("No item");
});

usesStory.it("where none is no choice, who deletes what is chosen can type another, or leaves it as it was", [], function* (page) {
	yield* page.types("Time zone", "");
	expect(page.value({ label: "Time zone" })).toBe("");
	yield* page.typesKey("Tab");
	expect([page.value({ label: "Time zone" }), page.calls()]).toStrictEqual(["Dublin", []]);
});

usesStory.it("who takes back what they typed has chosen nothing", [], function* (page) {
	yield* page.types("Required item", "zz");
	yield* page.types("Required item", "");
	yield* page.typesKey("Escape");
	expect(page.value({ label: "Required item" })).toBe("gone");
});

it(
	"Enter on a word that nothing matches does not send the form with the old choice",
	[draws((h) => h.form.on("submit", says("sent")).children(Combobox(h, "Size", SIZES, { error: "Too large", onPick: says, value: "l" })))],
	function* (page) {
		expect(page.fieldError({ label: "Size" })).toBe("Too large");
		yield* page.types("Size", "huge");
		yield* page.typesKey("Enter");
		expect(page.told()).toBe("");
	},
);

it(
	"somebody who stands in the field of a row stays there when the row above it goes",
	[
		draws((h, has) =>
			(has("a goes") ? ["b"] : ["a", "b"]).map((id) =>
				h.p.key(id).children(Combobox(h, "Size", SIZES, { onPick: (to) => says(to, { rowId: id }), value: "l" })),
			),
		),
	],
	function* (page) {
		yield* page.presses("Size", 1);
		yield* page.typesKey("Escape");
		yield* page.happens("a goes");
		expect(page.focusedPlace("Size")).toBe(0);
	},
);

const ALIKE = [
	["", "Empty"],
	[null, "None"],
	["null", "Null"],
] as const;
it(
	"what is picked is the very value that was given",
	[draws((h, has) => Combobox(h, "Size", ALIKE, { onPick: (value) => says(JSON.stringify(value)), value: has("null") ? null : "" }))],
	function* (page) {
		for (const [, words] of ALIKE) {
			yield* page.presses("Size");
			yield* page.types("Size", words);
			yield* page.typesKey("Enter");
		}
		expect(page.told()).toBe(ALIKE.map(([value]) => JSON.stringify(value)).join());
	},
);

usesStory.it("a name typed to its end and left with Tab is picked, and a part of one is not", [], function* (page) {
	yield* page.types("Time zone", "new yor");
	yield* page.typesKey("Tab");
	expect([page.value({ label: "Time zone" }), page.calls()]).toStrictEqual(["Dublin", []]);
	yield* page.types("Time zone", "new york");
	yield* page.typesKey("Tab");
	expect([page.value({ label: "Time zone" }), page.calls()]).toStrictEqual(["New York", [["settings.timeZone", { zone: "America/New_York" }]]]);
});

it(
	"what was typed before the choices came finds them when they do",
	[draws((h, has) => Combobox(h, "Size", has("they come") ? SIZES : [], { onPick: says, value: null }))],
	function* (page) {
		yield* page.presses("Size");
		yield* page.types("Size", "sma");
		yield* page.happens("they come");
		yield* page.typesKey("Enter");
		expect(page.told()).toBe("they come,s");
	},
);

for (const value of ["l", ["l", "s"]] as const) {
	it(
		`in a dialog, Escape closes the list and then the dialog, with ${value.length > 1 ? "several" : "one"} chosen, and takes nothing away`,
		[
			draws((h) =>
				Dialog(h, "Edit", { button: Button(h, "Open") }, () => Combobox(h, "Size", SIZES, { onPick: (to) => says(`picked ${to}`), value })),
			),
		],
		function* (page) {
			yield* page.presses("Open");
			yield* page.types("Size", "sma");
			yield* page.typesKey("Escape");
			expect(page.open()).toStrictEqual(["Edit"]);
			yield* page.typesKey("Escape");
			expect([page.open(), page.told()]).toStrictEqual([[], ""]);
		},
	);
}

it(
	"in a sheet a tap opens the list, and a pick by finger puts the keyboard away",
	[draws((h) => Dialog(h, "Order", { button: Button(h, "Edit") }, () => Combobox(h, "Size", SIZES, { onPick: says, value: "l" })))],
	function* (page) {
		yield* page.taps("Edit");
		yield* page.taps("Size");
		yield* page.tapsOption("Small");
		yield* page.settle();
		expect([page.told(), page.focused()]).toStrictEqual(["s", "nothing"]);
	},
);

it(
	"who types on a phone sees what fits before the word is done",
	[draws((h) => Combobox(h, "Size", SIZES, { onPick: says, value: "l" }))],
	function* (page) {
		yield* page.taps("Size");
		yield* page.composes("sma");
		expect(page.options()).toStrictEqual(["Small"]);
		yield* page.tapsOption("Small");
		expect(page.told()).toBe("s");
	},
);
