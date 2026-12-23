import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { nameAnsweredLate, nameTaken, orderOpensWith, orders } from "#test/order/story.tsx";

const emptyOrder = orderOpensWith({
	boxes: { least: "", most: "   " },
	name: "",
	parts: [
		{ id: "a", text: "Bell" },
		{ id: "b", text: "" },
	],
});
const MISSING = ["Name: Required", "At least: Required", "At most: Required", "Parts: Say which part", "Part 2: Say which part"];

orders.it(
	"an unfinished order says at each empty field what is missing, in the app's words where the schema has them, and sends nothing",
	[emptyOrder],
	function* ({ messages, movesPartToTop, saves, storedOrders }) {
		expect(yield* messages()).toStrictEqual([]);

		yield* saves();

		yield* outcomes([
			["messages", () => messages(), MISSING],
			["stored orders", () => storedOrders(), []],
		]);

		yield* movesPartToTop(2);

		expect(yield* messages()).toContain("Part 1: Say which part");
	},
);

orders.it(
	"a field speaks once she has left or changed it, and the others stay quiet",
	[orderOpensWith({ name: "", parts: [{ text: "" }] })],
	function* ({ leaves, messages, types }) {
		yield* leaves("Name");

		expect(yield* messages()).toStrictEqual(["Name: Required"]);

		yield* types("At least", "a few");

		expect(yield* messages()).toStrictEqual(["Name: Required", "At least: Expected a finite number"]);
	},
);

orders.it("two passwords that differ say so above the form until they match", [], function* ({ messages, saves, storedOrders, types }) {
	yield* types("Password", "correct horse");
	yield* types("Password again", "correct house");
	expect(yield* messages()).toStrictEqual([]);

	yield* saves();

	yield* outcomes([
		["messages", () => messages(), ["Order: The two passwords differ"]],
		["stored orders", () => storedOrders(), []],
	]);

	yield* types("Password again", "correct horse");

	expect(yield* messages()).toStrictEqual([]);
});

orders.it(
	"a slow answer about a name shows on that name and never on a newer one",
	[nameTaken("Grace"), nameAnsweredLate("Grace", "Mary")],
	function* ({ messages, nameAnswerArrives, types }) {
		yield* types("Name", "Grace");
		yield* types("Name", "Mary");

		yield* nameAnswerArrives("Grace");

		expect(yield* messages()).toStrictEqual([]);

		yield* types("Name", "Grace");

		expect(yield* messages()).toStrictEqual(["Name: Grace is taken"]);

		yield* types("Name", "Mary");

		expect(yield* messages()).toStrictEqual([]);
	},
);

orders.it(
	"checking without saving returns the values and keeps them unsaved",
	[],
	function* ({ checkAnswer, checks, fields, storedOrders, types, unsaved }) {
		yield* types("Name", "  Grace  ");

		yield* checks();

		yield* outcomes([
			["answer", () => checkAnswer(), { boxes: { least: 10, most: 20 }, name: "Grace" }],
			["fields", () => fields(), { Name: "  Grace  " }],
			["unsaved", () => unsaved(), true],
			["stored orders", () => storedOrders(), []],
		]);
	},
);

orders.it(
	"checking an order shows every message and returns the first of each part",
	[orderOpensWith({ boxes: { least: "", most: "a few" }, name: "" })],
	function* ({ checkAnswer, checks, messages }) {
		yield* checks();

		yield* outcomes([
			["messages", () => messages(), ["Name: Required", "At least: Required", "At most: Expected a finite number"]],
			["answer", () => checkAnswer(), { messages: { boxes: "Required", name: "Required" } }],
		]);
	},
);
