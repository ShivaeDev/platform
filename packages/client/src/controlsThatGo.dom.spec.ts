import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { removalsStory } from "#test/removals/story.ts";

removalsStory.it(
	"what stood beside a removed button gets the focus, and a key that is still held down does not press it",
	[],
	function* ({ focused, goes, holdsEnter, uses }) {
		uses("One");
		yield* goes("One");
		yield* outcomes([
			["focus", () => focused(), "Two"],
			["Enter, still held down", () => holdsEnter(), "it does nothing"],
		]);
	},
);

removalsStory.it("a button that goes after somebody clicked beside it brings no focus back", [], function* ({ clicksOn, focused, goes, uses }) {
	uses("One");
	yield* clicksOn("Text");
	yield* goes("One");
	yield* outcomes([["focus", () => focused(), "nothing"]]);
});

removalsStory.it(
	"whoever was typing in a field that goes does not land on a button, which the next space would press",
	[],
	function* ({ focused, goes, uses }) {
		uses("field");
		yield* goes("field");
		yield* outcomes([["focus", () => focused(), "div"]]);
	},
);

removalsStory.it("on a page that has just opened nothing takes the focus from its start", [], function* ({ focused, goes, opensPage, uses }) {
	uses("Two");
	opensPage();
	yield* goes("Two");
	expect(focused()).toBe("nothing");
});
