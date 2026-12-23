import { outcomes } from "#server/outcomes.ts";
import { reactRendering } from "#test/reactRendering.ts";

reactRendering.it("a closed screen leaves the page and releases its own atoms once", [], function* ({ closesFirst, page, resources }) {
	yield* closesFirst();
	yield* closesFirst();

	yield* outcomes([
		["the screens on the page", () => page(), ["second:2"]],
		["the atoms", () => resources(), { acquired: 2, released: 1 }],
	]);
});
