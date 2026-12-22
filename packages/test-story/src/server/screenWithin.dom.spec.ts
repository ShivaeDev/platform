import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusalOf } from "#test/attempt.ts";
import { scopedScreen } from "#test/scopedScreen.ts";

scopedScreen.it(
	"acts only inside its scope, named by a selector, an element or nested roles",
	[],
	function* ({ deliverySection, savedCity, text, within }) {
		const billing = within('[aria-label="Billing"]');
		yield* billing.enter({ label: "City" }, "London");
		yield* billing.click({ name: "Save", role: "button" });
		yield* outcomes([
			["Billing's city", () => savedCity("Billing"), "London"],
			["Delivery's city", () => savedCity("Delivery"), "Unsaved"],
		]);

		const address = within({ name: "Delivery", role: "region" }).within({ name: "Address", role: "form" });
		yield* address.enter("input", "Paris");
		expect((yield* address.find("input")).closest("section")).toBe(deliverySection());

		yield* within(deliverySection()).submit();
		yield* outcomes([
			["Billing's city", () => savedCity("Billing"), "London"],
			["Delivery's city", () => savedCity("Delivery"), "Paris"],
			["the whole screen", () => refusalOf(() => text("output")), 'threw: The screen has 2 matches for "output".'],
		]);
	},
);

scopedScreen.it("refuses a scope that does not name one place", [], function* ({ within }) {
	yield* outcomes([
		["two sections", () => refusalOf(() => within("section")), 'threw: The screen has 2 matches for "section".'],
		[
			"no such region",
			() => refusalOf(() => within({ name: "Missing", role: "region" })),
			'threw: The screen has 0 matches for region named "Missing".',
		],
	]);
});
