import { expect } from "vitest";
import { bakery, bakeryPage, flour, salt, yeast } from "#test/apps/bakery.ts";
import { housesPage, stockPage } from "#test/apps/stock.ts";
import { forms, holdsSaves } from "#test/page/formStory.ts";

forms.it(
	"what somebody else took out does not come back in silence because she had removed it and put it back",
	[stockPage({ id: "1", needs: { flour: 4, salt: 1 } }, { id: "1", needs: { salt: 1 } })],
	function* ({ got, inRow, presses, text, turns }) {
		yield* presses("Remove item 1");
		yield* presses("Put back item 1");
		yield* inRow("Item 2").types("Amount", "2");
		yield* turns();
		expect(text()).toContain("Keep mine");
		yield* presses("Take theirs");
		yield* presses("Take theirs");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ id: "1", needs: { salt: 2 } }]);
	},
);

forms.it(
	"an entry under an empty name stays",
	[stockPage({ id: "1", needs: { "": 7, " ": 8, "a.b": 9, salt: 1 } })],
	function* ({ got, inRow, presses, said }) {
		yield* inRow("Item 4").types("Amount", "2");
		yield* presses("Save");
		expect(said()).toBe("Done");
		expect(got()).toStrictEqual([{ id: "1", needs: { "": 7, " ": 8, "a.b": 9, salt: 2 } }]);
	},
);

forms.it(
	"a table that comes back from the server in another order was changed by nobody",
	[housesPage({ houses: [{ costs: { wood: 1 }, name: "Mill" }], id: "1" }, { houses: [{ costs: { ox: 2, wood: 1 }, name: "Mill" }], id: "1" })],
	function* ({ presses, text, turns, types, inRow, got }) {
		yield* presses("Add cost");
		yield* inRow("Cost 2").types("Which", "ox");
		yield* inRow("Cost 2").types("Amount", "2");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ houses: [{ costs: { ox: 2, wood: 1 }, name: "Mill" }], id: "1" }]);
		yield* types("Name (optional)", "Old mill");
		yield* turns();
		expect(text()).not.toContain("Keep mine");
	},
);

forms.it(
	"an item that she added and saved goes at the first press, also where she took out another during the save",
	[holdsSaves, bakeryPage({})],
	function* ({ answers, inRow, presses, text }) {
		yield* presses("Add item");
		yield* inRow("Item 3").picks("Yeast");
		yield* inRow("Item 3").types("Amount", "3");
		yield* presses("Save");
		yield* presses("Remove item 1");
		yield* answers();
		yield* presses("Remove item 2");
		expect(text()).not.toContain("Item 2");
	},
);

forms.it(
	"an item that she saved and somebody else took out later does not come back in silence with her next save",
	[bakeryPage({}, { needs: { [flour]: 4, [salt]: 1, [yeast]: 3 } }, { needs: { [flour]: 4, [salt]: 1 } }), holdsSaves],
	function* ({ answers, got, inRow, presses, turns, types }) {
		yield* presses("Add item");
		yield* inRow("Item 3").picks("Yeast");
		yield* inRow("Item 3").types("Amount", "3");
		yield* presses("Save");
		yield* inRow("Item 1").types("Amount", "5");
		yield* answers();
		yield* turns();
		yield* turns();
		yield* types("Title (optional)", "Rolls");
		yield* presses("Save");
		expect(got().at(-1)).toStrictEqual({ ...bakery, needs: { [flour]: 5, [salt]: 1 }, title: "Rolls" });
	},
);
