import { expect } from "vitest";
import { friend, stone, stranger, wood, workshopPage } from "#test/apps/workshop.ts";
import { forms } from "#test/page/formStory.ts";

const table = { flavor: { [friend]: "Good to see you" }, id: "table", needs: { [wood]: 4 }, steps: [], title: "Table" };

forms.it("she changes an amount, adds another item and cannot pick one that is there", [workshopPage(table)], function* ({ got, inRow, presses }) {
	yield* inRow("Item 1").types("Amount", "5");
	yield* presses("Add item");
	yield* inRow("Item 2").picks("Stone");
	yield* inRow("Item 2").types("Amount", "2");
	yield* presses("Save");

	expect(got()).toStrictEqual([{ ...table, needs: { [wood]: 5, [stone]: 2 } }]);
});

forms.it("a wrong amount is told in its row", [workshopPage(table)], function* ({ got, inRow, presses, said }) {
	yield* inRow("Item 1").types("Amount", "500");
	yield* presses("Save");
	expect(said()).toBe("Item 1, Amount: Enter 1 to 99.");
	expect(got()).toStrictEqual([]);
});

forms.it("once every item is there, there is no button for one more", [workshopPage(table)], function* ({ inRow, presses, text }) {
	yield* presses("Add item");
	yield* inRow("Item 2").picks("Stone");
	yield* presses("Add item");
	yield* inRow("Item 3").picks("Iron");
	expect(text()).not.toContain("Add item");
});

forms.it(
	"each level has its line, one that she leaves empty is not saved, and what she writes stays through a reload",
	[workshopPage(table)],
	function* ({ got, presses, reloads, types, value }) {
		yield* types("Stranger", "Who are you?");
		yield* types("Friend", "");
		yield* reloads();
		expect(value({ label: "Stranger" })).toBe("Who are you?");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...table, flavor: { [stranger]: "Who are you?" } }]);
	},
);

forms.it("what nobody touched goes back as it came", [workshopPage(table)], function* ({ got, presses, types }) {
	yield* types("Title (optional)", "Big table");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...table, title: "Big table" }]);
});

forms.it(
	"a step that comes only once is not offered again, and a cut may come as often as it likes",
	[workshopPage(table)],
	function* ({ got, inRow, presses }) {
		yield* presses("Add step");
		yield* inRow("Step 1").picks("Glue");
		yield* presses("Add step");
		expect(inRow("Step 2").takesNothing("Glue")).toBe(true);
		yield* inRow("Step 2").picks("Cut");
		yield* presses("Add step");
		yield* inRow("Step 3").picks("Cut");
		yield* presses("Save");
		expect(got()).toStrictEqual([
			{
				...table,
				steps: [
					{ kind: "glue", note: "" },
					{ kind: "cut", note: "" },
					{ kind: "cut", note: "" },
				],
			},
		]);
	},
);

forms.it(
	"a form that only shows has nothing to press and holds what is saved",
	[workshopPage(table, { readOnly: true })],
	function* ({ inRow, settle, text }) {
		yield* settle();
		expect(inRow("Item 1").takesNothing("Amount")).toBe(true);
		expect(inRow("Item 1").value("Amount")).toBe("4");
		expect(inRow("Item 1").value("Which")).toBe("Wood");
		expect(text()).not.toMatch(/Save|Add|Remove|optional|Stone/u);
	},
);

const steps = [
	{ kind: "cut", note: "" },
	{ kind: "glue", note: "Dry" },
] as const;
for (const [path, place] of [
	["title", "Title (optional): Table"],
	["steps.1.note", "Step 2, Note (optional): Dry"],
	["needs.wood", "Item 1, Amount: 4"],
	["flavor.level.friend", "Flavor (optional), Friend: Good to see you"],
] as const) {
	forms.it(`the page opens at ${path}`, [workshopPage({ ...table, steps }, { startAt: path })], function* ({ inHand, settle }) {
		yield* settle();
		expect(inHand()).toBe(place);
	});
}

forms.it("Ctrl+S saves what she changed, and nothing when nothing is new", [workshopPage(table)], function* ({ got, pressesSaveKeys, types }) {
	yield* pressesSaveKeys();
	expect(got()).toStrictEqual([]);
	yield* types("Title (optional)", "Desk");
	yield* pressesSaveKeys();
	expect(got()).toStrictEqual([{ ...table, title: "Desk" }]);
});

forms.it(
	"a thing that is there twice says so with the words of its schema",
	[workshopPage({ ...table, steps: [steps[1], steps[1]] })],
	function* ({ got, presses, said, types }) {
		yield* types("Title (optional)", "Desk");
		yield* presses("Save");
		expect(said()).toContain("This step comes once");
		expect(got()).toStrictEqual([]);
	},
);
