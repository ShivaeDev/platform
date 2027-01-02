import { expect } from "vitest";
import { bakeryPage, de } from "#test/apps/bakery.ts";
import { forms, holdsSaves } from "#test/page/formStory.ts";

const [english, german] = ["English", "German"];

forms.it(
	"what she was writing is there again once the form may be changed again",
	[bakeryPage({}, { readOnly: true }, {})],
	function* ({ got, inRow, presses, pressesSaveKeys, turns, types, value }) {
		yield* types(english, "Hi");
		yield* presses("Add item");
		yield* inRow("Item 3").types("Amount", "3");
		yield* turns();
		expect(value({ label: english })).toBe("Hello");
		yield* pressesSaveKeys();
		yield* turns();
		expect([got(), value({ label: english }), inRow("Item 3").value("Amount")]).toStrictEqual([[], "Hi", "3"]);
	},
);

forms.it(
	"the published version stands there as it is, also when the save of another one ends meanwhile",
	[holdsSaves, bakeryPage({}, { readOnly: true, title: "Bread" }, {})],
	function* ({ answers, got, presses, turns, types, value }) {
		yield* types("Title (optional)", "Rolls");
		yield* presses("Save");
		yield* types("Title (optional)", "Rolls and bread");
		yield* presses("Save");
		yield* turns();
		yield* answers();
		expect([got().length, value({ label: "Title" })]).toStrictEqual([1, "Bread"]);
		yield* turns();
		expect(value({ label: "Title (optional)" })).toBe("Rolls and bread");
	},
);

forms.it(
	"a button of the page changes nothing in a form that only shows",
	[bakeryPage({ readOnly: true }, { welcome: { [de]: "Hallo" } })],
	function* ({ presses, turns, value }) {
		yield* presses("Greet");
		yield* turns();
		expect(value({ label: german })).toBe("Hallo");
	},
);

forms.it(
	"the page points elsewhere while she writes, and her next letter stays in her field",
	[bakeryPage({}, { startAt: "needs.salt" })],
	function* ({ inHand, turns, types }) {
		yield* types("Title (optional)", "Rolls");
		yield* turns();
		expect(inHand()).toBe("Title (optional): Rolls");
	},
);

forms.it(
	"the page points elsewhere while nobody writes, and the cursor goes there",
	[bakeryPage({}, { startAt: "needs.salt" })],
	function* ({ inHand, turns }) {
		yield* turns();
		expect(inHand()).toBe("Item 2, Amount: 1");
	},
);

forms.it(
	"the page opens at what is left where her text from before took the row out",
	[bakeryPage({ startAt: "needs.salt" })],
	function* ({ inHand, presses, reloads }) {
		yield* presses("Remove item 2");
		yield* reloads();
		expect(inHand()).toBe("Which, Flour: on");
	},
);
