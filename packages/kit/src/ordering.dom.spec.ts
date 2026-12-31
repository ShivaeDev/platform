import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { orderStory } from "#test/orderStory.ts";

const HINT = "It stands on the mug";

orderStory.it(
	"what is missing is said with the field and the group it belongs to",
	[],
	function* ({ enter, fieldError, group, orders, picks, settle }) {
		yield* outcomes([
			["the name", () => fieldError({ label: "Name" }), HINT],
			["the size", () => group("Size"), { invalid: false, says: "" }],
		]);

		yield* orders();
		yield* outcomes([
			["the name", () => fieldError({ label: "Name" }), `${HINT} Who is it for?`],
			["the size", () => group("Size"), { invalid: true, says: "Pick a size" }],
		]);

		yield* enter({ label: "Name" }, "Alice");
		yield* picks("Large");
		yield* settle();
		yield* outcomes([
			["the name", () => fieldError({ label: "Name" }), HINT],
			["the size", () => group("Size"), { invalid: false, says: "" }],
		]);
	},
);

orderStory.it("a screen reader hears the words of every control, and nothing of its icons", [], function* ({ controls, settle }) {
	yield* settle();
	expect(controls()).toStrictEqual([
		"textbox Name: It stands on the mug",
		"combobox Sent by",
		"textbox Note",
		"radiogroup Size",
		"radio Small",
		"radio Large",
		"checkbox Wrap it as a gift: In blue paper",
		"switch Mail me when it leaves",
		"button Start over",
		"button Order",
	]);
});

orderStory.it("only the save button sends the form, and what the page chains onto a control reaches it", [], function* (page) {
	yield* page.enter({ label: "Name" }, "Alice");
	yield* page.enter({ label: "Note" }, "Blue, please");
	yield* page.select({ label: "Sent by" }, "Courier");
	yield* page.picks("Small");
	yield* page.click({ label: "Wrap it as a gift" });
	yield* page.click({ label: "Mail me when it leaves" });
	yield* page.settle();
	expect(page.text({ name: "Your mug", role: "region" })).toBe("Your mug\nWhat we make\nSmallGiftMail\nBy Courier\nBlue, please");

	yield* page.orders();
	expect(page.text("[role=status]")).toBe("Ordered");

	yield* page.click({ name: "Start over", role: "button" });
	yield* page.settle();
	expect(page.text()).not.toContain("Ordered");
	expect(page.value({ label: "Name" })).toBe("");
});
