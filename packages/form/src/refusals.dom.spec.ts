import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { missingNoteRefused, nameRefused, orderOpensWith, orders, partRefused } from "#test/order/story.tsx";

const chainSoldOut = partRefused("Chain", "Sold out");

orders.it(
	"a refused field says why until she changes it, and then the order saves",
	[nameRefused("Ada", "Already used"), missingNoteRefused("Say where it goes")],
	function* ({ leaves, messages, saves, storedOrders, types }) {
		yield* saves();
		expect(yield* messages()).toStrictEqual(["Name: Already used"]);

		yield* leaves("Name");
		expect(yield* messages()).toStrictEqual(["Name: Already used"]);

		yield* types("Name", "");
		expect(yield* messages()).toStrictEqual(["Name: Required"]);

		yield* types("Name", "Grace");
		expect(yield* messages()).toStrictEqual([]);

		yield* saves();
		expect(yield* messages()).toStrictEqual(["Note: Say where it goes"]);

		yield* types("Note", "To the shed");
		yield* saves();

		yield* outcomes([
			["messages", () => messages(), []],
			["stored orders", () => storedOrders(), [{ name: "Grace", note: "To the shed" }]],
		]);
	},
);

orders.it(
	"a refusal is gone once the server accepts the same order",
	[nameRefused("Ada", "Already used")],
	function* ({ messages, saves, serverAcceptsEverything, storedOrders }) {
		yield* saves();
		expect(yield* messages()).toStrictEqual(["Name: Already used"]);

		yield* serverAcceptsEverything();
		yield* saves();

		yield* outcomes([
			["messages", () => messages(), []],
			["stored orders", () => storedOrders(), [{ name: "Ada" }]],
		]);
	},
);

orders.it(
	"a refusal of a name she has since replaced shows nowhere",
	[nameRefused("Ada", "Already used")],
	function* ({ messages, savesAndWaits, serverAnswers, types }) {
		yield* savesAndWaits();
		yield* types("Name", "Grace");

		yield* serverAnswers();

		expect(yield* messages()).toStrictEqual([]);
	},
);

orders.it(
	"a refused part keeps its message wherever it moves",
	[chainSoldOut],
	function* ({ addsPart, discards, messages, movesPartToTop, removesPart, savesAndWaits, serverAnswers, serverSends }) {
		yield* savesAndWaits();
		yield* movesPartToTop(3);

		yield* serverAnswers();
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 3: Sold out"]);

		yield* removesPart(1);
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 2: Sold out"]);

		yield* addsPart("Chain");
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 3: Sold out"]);

		yield* serverSends({
			parts: [
				{ id: 2, text: "Chain" },
				{ id: 1, text: "Bell" },
			],
		});
		yield* discards();
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 1: Sold out"]);
	},
);

orders.it(
	"changing or removing the refused part takes its message away for good",
	[chainSoldOut],
	function* ({ discards, messages, removesPart, saves, savesAndWaits, serverAnswers, types }) {
		yield* saves();
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 2: Sold out"]);

		yield* types("Part 2", "Belt");
		yield* types("Part 2", "Chain");
		expect(yield* messages()).toStrictEqual([]);

		yield* saves();
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 2: Sold out"]);

		yield* removesPart(2);
		yield* discards();
		expect(yield* messages()).toStrictEqual([]);

		yield* savesAndWaits();
		yield* removesPart(2);
		yield* serverAnswers();
		expect(yield* messages()).toStrictEqual([]);
	},
);

orders.it(
	"parts without an id keep a refusal at its place while the same text stands there, and lose it with the text",
	[chainSoldOut, orderOpensWith({ parts: [{ text: "Bell" }, { text: "Chain" }, { text: "Tyre" }] })],
	function* ({ messages, removesPart, saves }) {
		yield* saves();

		yield* removesPart(3);
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 2: Sold out"]);

		yield* removesPart(1);
		expect(yield* messages()).toStrictEqual([]);
	},
);

orders.it(
	"of two parts with the same id, the one that stays never takes over the other's refusal",
	[
		chainSoldOut,
		orderOpensWith({
			parts: [
				{ id: "a", text: "Chain" },
				{ id: "a", text: "Chain" },
			],
		}),
	],
	function* ({ messages, removesPart, saves }) {
		yield* saves();
		expect(yield* messages()).toStrictEqual(["Parts: Sold out", "Part 1: Sold out"]);

		yield* removesPart(1);

		expect(yield* messages()).toStrictEqual([]);
	},
);
