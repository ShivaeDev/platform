import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { opens, shelf } from "#test/shelf/story.ts";

const LOANS = "text of loans";

shelf.it(
	"a part for whoever keeps the loans is on the page only while she keeps them, and what she typed below it stays",
	[opens("/desk")],
	function* ({ ada }) {
		yield* ada.types("Note", "half a no");
		expect(yield* ada.sees()).not.toContain(LOANS);

		yield* ada.becomes("Ada", { keepsLoans: true });
		yield* outcomes([
			["she sees", () => ada.sees(), expect.stringContaining(LOANS)],
			["what she typed", () => ada.written("Note"), "half a no"],
		]);

		yield* ada.becomes("Ada");
		yield* outcomes([
			["she sees", () => ada.sees(), expect.not.stringContaining(LOANS)],
			["what she typed", () => ada.written("Note"), "half a no"],
		]);
	},
);

shelf.it("nothing is read for whoever does not keep the loans, so she hears of no fault in them", [opens("/")], function* ({ ada, theServer }) {
	yield* theServer.breaks("loans");

	yield* ada.landsOn("/desk");

	yield* outcomes([
		["where", () => ada.isAt(), { address: "/desk", heading: "Your desk", window: "Your desk" }],
		["told", () => ada.sees(), expect.not.stringContaining("Could not")],
	]);
});
