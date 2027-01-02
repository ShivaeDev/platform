import { expect } from "vitest";
import { notes, notesPage, shop, shopPage, stone, wood } from "#test/apps/tables.ts";
import { forms, refuses } from "#test/page/formStory.ts";

forms.it("a day is closed until she ticks it, and then it needs both hours", [shopPage(shop)], function* ({ got, inRow, picks, presses, said }) {
	yield* picks("Tuesday");
	yield* inRow("Tuesday").types("Opens", "9");
	yield* presses("Save");
	expect(said()).toBe("Hours, Tuesday, Closes: Required.");
	yield* inRow("Tuesday").types("Closes", "8");
	yield* presses("Save");
	expect(said()).toBe("Hours, Tuesday: Closes before it opens.");
	yield* inRow("Tuesday").types("Closes", "12");
	yield* picks("Monday");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...shop, hours: { tue: { closes: 12, opens: 9 } } }]);
});

forms.it(
	"what a button fills in stands in the field of its key, and the other keys keep theirs",
	[shopPage(shop)],
	function* ({ got, inRow, presses }) {
		yield* presses("As last year");
		expect(inRow("Wood").value("From")).toBe("7");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...shop, stock: { ...shop.stock, [wood]: { closes: 9, opens: 7 } } }]);
	},
);

forms.it(
	"what somebody else wrote is told by the word of its key",
	[shopPage(shop, { ...shop, stock: { [stone]: { closes: 6, opens: 5 } } })],
	function* ({ inRow, text, turns }) {
		yield* inRow("Stone").types("To", "3");
		yield* turns();
		expect(text()).toContain("Stock, theirs\nStone: 5, 6\nKeep mineTake");
	},
);

forms.it(
	"the server's refusal stands at its key",
	[refuses("stock.stone.grey.opens", "Too early"), shopPage(shop)],
	function* ({ inRow, presses, said }) {
		yield* inRow("Stone").types("To", "3");
		yield* presses("Save");
		expect(said()).toBe("Stock, Stone, From: Too early.");
	},
);

forms.it("an entry without its key is told and not left out", [notesPage(notes)], function* ({ got, inRow, presses, said }) {
	yield* presses("Add word");
	yield* inRow("Word 1").types("Means (optional)", "Hello");
	yield* presses("Save");
	expect(said()).toBe("Word 1, Name: Required.");
	expect(got()).toStrictEqual([]);
});

forms.it("a number that is a key twice is told", [notesPage({ ...notes, levels: { 1: 5 } })], function* ({ got, inRow, presses, said }) {
	yield* presses("Add level");
	yield* inRow("Level 2").types("Number", "1");
	yield* inRow("Level 2").types("Points", "9");
	yield* presses("Save");
	expect(said()).toBe("Level 2, Number: This is in the list already.");
	expect(got()).toStrictEqual([]);
});

forms.it("a table that is absent stays absent, and an empty text stays where it was", [notesPage(notes)], function* ({ got, presses, types }) {
	yield* types("Stone", "Heavy");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...notes, texts: { [wood]: "", [stone]: "Heavy" } }]);
});

forms.it(
	"a row half written does not stop the page, and the schema's words say what comes twice",
	[notesPage(notes)],
	function* ({ inRow, presses, said }) {
		yield* presses("Add tag");
		yield* inRow("Tag 1").types("Name", "Red");
		yield* presses("Add tag");
		yield* inRow("Tag 2").types("Name", "red");
		yield* presses("Save");
		expect(said()).toBe("Tag 2: This tag is there.");
	},
);

forms.it(
	"she reads what somebody else wrote for a day before she chooses whose to save",
	[shopPage(shop, { ...shop, hours: { mon: { closes: 22, opens: 9 } } }, { ...shop, hours: {} })],
	function* ({ inRow, text, turns }) {
		yield* inRow("Monday").types("Closes", "20");
		yield* turns();
		expect(text()).toContain("Hours, Monday, theirs\n9, 22");
		yield* turns();
		expect(text()).toContain("Hours, Monday, theirs\nThey left it empty.");
	},
);
