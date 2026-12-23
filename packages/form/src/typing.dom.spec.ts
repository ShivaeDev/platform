import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { orderOpensWith, orders, savesFail, takesServerSpelling } from "#test/order/story.tsx";

orders.it(
	"what she types is saved as the schema reads it, and her input keeps it as typed",
	[],
	function* ({ fields, saves, storedOrders, types, unsaved }) {
		yield* types("Name", "  Grace  ");
		yield* types("At least", " 12 ");
		expect(yield* unsaved()).toBe(true);

		yield* saves();

		yield* outcomes([
			["stored orders", () => storedOrders(), [{ boxes: { least: 12, most: 20 }, name: "Grace" }]],
			["fields", () => fields(), { "At least": " 12 ", Name: "  Grace  " }],
			["unsaved", () => unsaved(), false],
		]);
	},
);

orders.it("typing the saved value back leaves nothing unsaved", [], function* ({ saves, types, unsaved }) {
	yield* types("Name", "Grace");
	expect(yield* unsaved()).toBe(true);
	yield* types("Name", "Ada");
	expect(yield* unsaved()).toBe(false);

	yield* types("Name", "Grace");
	yield* saves();
	yield* types("Name", "Ada");

	expect(yield* unsaved()).toBe(true);
});

orders.it(
	"what she types while a save is on its way stays, and is unsaved until she types the saved value back",
	[],
	function* ({ fields, savesAndWaits, serverAnswers, storedOrders, types, unsaved }) {
		yield* types("Name", "Grace");
		yield* savesAndWaits();
		yield* types("Name", "Grace Hopper");

		yield* serverAnswers();

		yield* outcomes([
			["stored orders", () => storedOrders(), [{ name: "Grace" }]],
			["fields", () => fields(), { Name: "Grace Hopper" }],
			["unsaved", () => unsaved(), true],
		]);

		yield* types("Name", "Grace");

		expect(yield* unsaved()).toBe(false);
	},
);

orders.it(
	"saving again while the first save waits gives the first one up and saves the latest",
	[],
	function* ({ fields, givenUp, inUse, saves, savesAndWaits, storedOrders, types, unsaved }) {
		yield* types("Name", "Grace");
		yield* savesAndWaits();
		yield* types("Name", "Mary");

		yield* saves();

		yield* outcomes([
			["given up", () => givenUp(), ["Grace"]],
			["held by the first save", () => inUse(), ["connection", "save"]],
			["stored orders", () => storedOrders(), [{ name: "Mary" }]],
			["fields", () => fields(), { Name: "Mary" }],
			["unsaved", () => unsaved(), false],
		]);
	},
);

orders.it("closing the app ends a running save and frees what it held", [], function* ({ closes, givenUp, inUse, savesAndWaits, storedOrders }) {
	yield* savesAndWaits();
	expect(yield* inUse()).toStrictEqual(["connection", "save"]);

	yield* closes();

	yield* outcomes([
		["given up", () => givenUp(), ["Ada"]],
		["still in use", () => inUse(), []],
		["stored orders", () => storedOrders(), []],
	]);
});

orders.it(
	"a save that fails says why and keeps what she typed",
	[savesFail("The server is away")],
	function* ({ fields, messages, saves, types, unsaved }) {
		yield* types("Name", "Grace");

		yield* saves();

		yield* outcomes([
			["messages", () => messages(), ["Save: The server is away"]],
			["fields", () => fields(), { Name: "Grace" }],
			["unsaved", () => unsaved(), true],
		]);
	},
);

orders.it(
	"a refresh fills what she left alone, and discarding goes back to it",
	[orderOpensWith({ note: "Ring twice" })],
	function* ({ discards, fields, saves, serverSends, storedOrders, types, unsaved }) {
		yield* types("Name", "Grace");

		yield* serverSends({ boxes: { least: "10", most: "25" }, name: "Mary" });

		expect(yield* fields()).toMatchObject({ "At most": "25", Name: "Grace", Note: "" });

		yield* types("Note", "Leave it at the door");
		yield* discards();

		yield* outcomes([
			["fields", () => fields(), { "At most": "25", Name: "Mary", Note: "" }],
			["unsaved", () => unsaved(), false],
		]);

		yield* saves();

		expect(yield* storedOrders()).toStrictEqual([
			{
				boxes: { least: 10, most: 25 },
				name: "Mary",
				parts: [
					{ id: 1, text: "Bell" },
					{ id: 2, text: "Chain" },
					{ id: 3, text: "Tyre" },
				],
			},
		]);
	},
);

orders.it(
	"a refresh with the save's own result, before its answer, shows the server's spelling",
	[takesServerSpelling],
	function* ({ fields, savesAndWaits, serverAnswers, serverSends, types, unsaved }) {
		yield* types("Name", "  Grace  ");
		yield* savesAndWaits();
		yield* serverSends({ name: "Grace" });

		yield* serverAnswers();

		yield* outcomes([
			["fields", () => fields(), { Name: "Grace" }],
			["unsaved", () => unsaved(), false],
		]);
	},
);

orders.it(
	"someone else's change that arrives before the answer leaves her saved value, and discarding shows the change",
	[takesServerSpelling],
	function* ({ discards, fields, savesAndWaits, serverAnswers, serverSends, types, unsaved }) {
		yield* types("Name", "Grace");
		yield* savesAndWaits();
		yield* serverSends({ name: "Mary" });

		yield* serverAnswers();

		yield* outcomes([
			["fields", () => fields(), { Name: "Grace" }],
			["unsaved", () => unsaved(), false],
		]);

		yield* discards();

		expect(yield* fields()).toMatchObject({ Name: "Mary" });
	},
);

orders.it(
	"what she typed after saving outlives both the refresh and the answer, and the next refresh fills only the rest",
	[takesServerSpelling],
	function* ({ fields, savesAndWaits, serverAnswers, serverSends, types, unsaved }) {
		yield* types("Name", "Grace");
		yield* types("Note", "Ring twice");
		yield* savesAndWaits();
		yield* serverSends({ name: "Mary" });
		yield* types("Name", "Grace Hopper");

		yield* serverAnswers();

		yield* outcomes([
			["fields", () => fields(), { Name: "Grace Hopper", Note: "Ring twice" }],
			["unsaved", () => unsaved(), true],
		]);

		yield* serverSends({ name: "Grace", note: "Ring once" });

		expect(yield* fields()).toMatchObject({ Name: "Grace Hopper", Note: "Ring once" });
	},
);

orders.it("changing one number of a group leaves the other", [], function* ({ fields, saves, storedOrders, types }) {
	yield* types("At least", "12");

	expect(yield* fields()).toMatchObject({ "At least": "12", "At most": "20" });

	yield* saves();

	expect(yield* storedOrders()).toMatchObject([{ boxes: { least: 12, most: 20 } }]);
});

orders.it(
	"an edit that she discards or saves has no origin any more, and what she types while the save runs grew from what was saved",
	[],
	function* ({ discards, origins, saves, savesAndWaits, serverAnswers, serverSends, types }) {
		yield* types("Name", "Grace");
		expect(yield* origins()).toStrictEqual({ name: "Ada" });

		yield* discards();
		expect(yield* origins()).toStrictEqual({});

		yield* types("Name", "Grace");
		yield* savesAndWaits();
		yield* serverSends({ name: "Mary" });
		yield* types("Name", "Grace Hopper");
		yield* serverAnswers();
		expect(yield* origins()).toStrictEqual({ name: "Grace" });

		yield* saves();

		expect(yield* origins()).toStrictEqual({});
	},
);
