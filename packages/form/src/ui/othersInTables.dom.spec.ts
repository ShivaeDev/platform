import { expect } from "vitest";
import { bakery, bakeryPage, de, en, flour, salt, yeast } from "#test/apps/bakery.ts";
import { forms, offline } from "#test/page/formStory.ts";

const [english, german] = ["English", "German"];

forms.it(
	"two people who write in different languages both keep their text, and nobody is asked",
	[bakeryPage({}, { welcome: { [de]: "Servus", [en]: "Hello" } })],
	function* ({ got, presses, text, turns, types, value }) {
		yield* types(english, "Hi");
		yield* turns();
		expect(value({ label: german })).toBe("Servus");
		expect(text()).not.toContain("Choose whose");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...bakery, welcome: { [de]: "Servus", [en]: "Hi" } }]);
	},
);

forms.it(
	"what she adds stands beside what somebody else changed and took out meanwhile",
	[bakeryPage({}, { needs: { [flour]: 9 } })],
	function* ({ got, inRow, presses, text, turns }) {
		yield* presses("Add item");
		yield* inRow("Item 3").picks("Yeast");
		yield* inRow("Item 3").types("Amount", "3");
		yield* turns();
		expect([inRow("Item 1").value("Amount"), inRow("Item 2").value("Amount")]).toStrictEqual(["9", "3"]);
		expect(text()).not.toContain("Choose whose");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...bakery, needs: { [flour]: 9, [yeast]: 3 } }]);
	},
);

const both = bakeryPage({}, { needs: { [flour]: 9, [yeast]: 5 } });
for (const [whose, needs] of [
	["Keep mine", { [flour]: 5, [salt]: 2, [yeast]: 5 }],
	["Take theirs", { [flour]: 9, [yeast]: 5 }],
] as const) {
	forms.it(
		`she is asked about the items that both changed, and "${whose}" leaves the others alone`,
		[both],
		function* ({ got, inRow, presses, text, turns }) {
			yield* inRow("Item 1").types("Amount", "5");
			yield* inRow("Item 2").types("Amount", "2");
			yield* turns();
			expect(text()).toContain("Needs, theirs\nFlour: 9\nSalt: nothing\nKeep mine");
			yield* presses(whose);
			if (whose === "Take theirs") {
				yield* presses(whose);
			}
			yield* presses("Save");
			expect(got()).toStrictEqual([{ ...bakery, needs }]);
		},
	);
}

forms.it(
	"a button fills the keys that it names, so what somebody else wrote for another one stands beside them",
	[bakeryPage({}, { welcome: { [de]: "Hallo", [en]: "Howdy" } })],
	function* ({ got, presses, text, turns }) {
		yield* presses("Greet");
		yield* turns();
		expect(text()).not.toContain("Choose whose");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...bakery, welcome: { [de]: "Moin", [en]: "Howdy" } }]);
	},
);

forms.it("a button that fills in one key leaves what she wrote for another", [bakeryPage({})], function* ({ got, presses, types }) {
	yield* types(english, "Hi");
	yield* presses("Greet in German");
	yield* presses("Save");
	expect(got()).toStrictEqual([{ ...bakery, welcome: { [de]: "Moin", [en]: "Hi" } }]);
});

forms.it(
	"an item whose save had arrived though its answer was lost is not somebody else's",
	[offline, bakeryPage({}, { needs: { ...bakery.needs, [yeast]: 3 } })],
	function* ({ comesBack, got, inRow, presses, text, turns }) {
		yield* presses("Add item");
		yield* inRow("Item 3").picks("Yeast");
		yield* inRow("Item 3").types("Amount", "3");
		yield* presses("Save");
		yield* inRow("Item 3").types("Amount", "4");
		yield* turns();
		expect(text()).not.toContain("Choose whose");
		yield* comesBack();
		yield* presses("Save");
		expect(got().at(-1)).toStrictEqual({ ...bakery, needs: { ...bakery.needs, [yeast]: 4 } });
	},
);

forms.it(
	"an item that she took out and a form saved by itself comes back with its amount",
	[bakeryPage({ byItself: true })],
	function* ({ got, presses }) {
		yield* presses("Remove item 1");
		yield* presses("Put back item 1");
		expect(got()).toStrictEqual([{ ...bakery, needs: { [salt]: 1 } }, bakery]);
	},
);

forms.it(
	"a row half written waits through a reload and somebody else's change",
	[bakeryPage({}, { needs: { [flour]: 9, [salt]: 1 } })],
	function* ({ got, inRow, presses, reloads, said, turns }) {
		yield* presses("Add item");
		yield* inRow("Item 3").types("Amount", "3");
		yield* reloads();
		yield* turns();
		yield* presses("Save");
		expect([got(), said()]).toStrictEqual([[], "Item 3, Which: Pick one."]);
		yield* inRow("Item 3").picks("Yeast");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...bakery, needs: { [flour]: 9, [salt]: 1, [yeast]: 3 } }]);
	},
);

forms.it(
	"a list that breaks its rule since before says so in the row",
	[bakeryPage({ helpers: [{ who: "Ada" }, { who: "Ada" }] })],
	function* ({ got, presses, said, types }) {
		yield* types("Title (optional)", "Rolls");
		yield* presses("Save");
		expect([got(), said()]).toStrictEqual([[], "Helper 2: This person helps already."]);
		yield* presses("Remove helper 2");
		yield* presses("Save");
		expect(got()).toStrictEqual([{ ...bakery, helpers: [{ who: "Ada" }], title: "Rolls" }]);
	},
);
