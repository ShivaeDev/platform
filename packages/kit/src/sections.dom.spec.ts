import { expect } from "vitest";
import { Details } from "#Details.ts";
import { Input } from "#Input.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { sectionsStory } from "#test/sectionsStory.ts";

const { draws, it } = drawnStory;

sectionsStory.it("somebody opens one section and closes another, and Back brings the page as they left it", [], function* (page) {
	expect(page.openSections()).toStrictEqual(["Steps"]);

	yield* page.presses("Stack");
	yield* page.presses("Steps");
	expect(page.openSections()).toStrictEqual(["Stack"]);

	yield* page.presses("Go elsewhere");
	expect(page.openSections()).toStrictEqual([]);
	yield* page.presses("Back");
	expect(page.openSections()).toStrictEqual(["Stack"]);
});

it(
	"a section that was open because it had a filter stays open while somebody empties the filter",
	[
		draws((h, has) =>
			Details(h, "Filters")
				.open(!has(""))
				.children(
					Input(h, "Place")
						.value(has("") ? "" : "Cork")
						.on("input", ({ value }) => says(value)),
				),
		),
	],
	function* (page) {
		yield* page.types("Place", "");
		expect(page.exists("details[open]")).toBe(true);
	},
);

for (const [what, before, after] of [
	["a newer one comes above it", ["a", "b", "c"], ["new", "a", "b", "c"]],
	["the one above it goes", ["a", "b", "c"], ["b", "c"]],
] as const) {
	it(
		`the error that somebody reads stays open when ${what}`,
		[draws((h, has) => h.ul((has(what) ? after : before).map((id) => h.li.key(id).children(Details(h, "Stack").children(h.pre(`Error in ${id}`))))))],
		function* (page) {
			yield* page.presses("Stack", 1);
			yield* page.happens(what);
			expect(page.text("details[open] pre")).toBe("Error in b");
		},
	);
}
