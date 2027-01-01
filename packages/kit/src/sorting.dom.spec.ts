import { expect } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { SortableList } from "#SortableList.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";
import { api } from "#test/uses/api.ts";
import { usesStory } from "#test/usesStory.ts";

const { draws, it } = drawnStory;

const REGIONS = ["Meadow", "Ridge", "Coast"];

usesStory.it("a row moved with the keyboard is saved, and the focus stays on it", [], function* (page) {
	yield* page.presses("Move Coast");
	expect(page.statuses()).toStrictEqual([
		"Coast is picked up at 3 of 3, below Ridge. Move it with the arrow keys and press again, or press the button of another row to put it there. Escape leaves it.",
	]);
	yield* page.typesKey("Home");
	expect(page.statuses()).toStrictEqual(["Coast would be 1 of 3."]);
	yield* page.typesKey("Enter");
	yield* page.presses("Move Coast");
	expect([page.rows("Regions"), page.calls(), page.focused()]).toStrictEqual([
		["Coast", "Meadow", "Ridge"],
		[["descriptors.reorder", { slugs: ["coast", "meadow", "ridge"] }]],
		"Move Coast",
	]);
});

usesStory.it("a screen reader hears what a row would stand below, and Escape leaves it where it was", [], function* (page) {
	yield* page.presses("Move Meadow");
	yield* page.typesKey("ArrowDown");
	expect(page.statuses()).toStrictEqual(["Meadow would be 2 of 3, below Ridge."]);
	yield* page.typesKey("Escape");
	expect([page.rows("Regions"), page.calls()]).toStrictEqual([REGIONS, []]);
});

usesStory.it("an order that could not be saved goes back and says so", [], function* (page) {
	page.serverHolds();
	yield* page.presses("Move Meadow");
	yield* page.typesKey("End");
	yield* page.presses("Move Meadow");
	expect(page.rows("Regions")).toStrictEqual(["Ridge", "Coast", "Meadow"]);
	page.serverFails();
	yield* page.serverAnswers();
	expect([page.rows("Regions"), page.alerts()]).toStrictEqual([REGIONS, ["Something went wrong. Try again."]]);
});

usesStory.it("a second move while the first is saved goes from what the person sees, and is saved after it", [], function* (page) {
	page.serverHolds();
	yield* page.presses("Move Meadow");
	yield* page.presses("Move Coast");
	yield* page.presses("Move Ridge");
	yield* page.presses("Move Meadow");
	expect(page.rows("Regions")).toStrictEqual(["Coast", "Meadow", "Ridge"]);
	yield* page.serverAnswers();
	expect(page.calls().map(([, input]) => input)).toStrictEqual([{ slugs: ["ridge", "coast", "meadow"] }, { slugs: ["coast", "meadow", "ridge"] }]);
});

usesStory.it("an order that only the page keeps reaches it", [], function* (page) {
	yield* page.presses("Move Bake bread");
	yield* page.presses("Move Pick herbs");
	expect(page.rows("Queue")).toStrictEqual(["Bake bread", "Pick herbs", "Smelt ore"]);
});

it(
	"a row that comes or goes elsewhere while an order is saved does so in it, and the page hears when it is saved",
	[
		draws((h, has) =>
			SortableList(
				h,
				"Steps",
				["a", ...(has("b goes") ? [] : ["b"]), ...(has("x comes") ? ["x"] : []), "c"],
				{ id: String, name: (id) => id.toUpperCase(), onDone: says("saved"), runs: (slugs) => send(api.descriptors.reorder, { slugs }) },
				(id) => Button(h, `Look at ${id}`),
			),
		),
	],
	function* (page) {
		page.serverHolds();
		yield* page.presses("Move C");
		yield* page.presses("Move A");
		yield* page.happens("x comes");
		expect(page.rows("Steps")).toStrictEqual(["C", "A", "B", "X"]);
		yield* page.happens("b goes");
		expect([page.rows("Steps"), page.told()]).toStrictEqual([["C", "A", "X"], "x comes,b goes"]);
		yield* page.serverAnswers();
		expect(page.told()).toBe("x comes,b goes,saved");
	},
);

it(
	"a list that cannot be sorted now says why",
	[
		draws((h) =>
			SortableList(
				h,
				"Steps",
				["a", "b"],
				{ disabled: "Pause to reorder", id: String, name: (id) => id.toUpperCase(), onPick: (order) => says(order.join()) },
				String,
			),
		),
	],
	function* (page) {
		yield* page.presses("Move A");
		expect([page.text(), page.controls("Move A")[0]?.hasAttribute("disabled")]).toStrictEqual([expect.stringContaining("Pause to reorder"), true]);
	},
);

usesStory.it("a number that a row shows is that of the place where it stands, also while the order is saved", [], function* (page) {
	page.serverHolds();
	yield* page.presses("Move Coast");
	yield* page.typesKey("Home");
	yield* page.presses("Move Coast");
	expect([...(page.element("ol")?.querySelectorAll(".kit-list-value") ?? [])].map(({ textContent }) => textContent)).toStrictEqual(["1", "2", "3"]);
});

usesStory.it("a row that stands for a run of steps takes them along, and they come back once each", [], function* (page) {
	yield* page.presses("Move Chop wood");
	yield* page.typesKey("End");
	yield* page.presses("Move Chop wood");
	yield* page.presses("Move Cook fish");
	yield* page.typesKey("Home");
	yield* page.presses("Move Cook fish");
	expect(page.rows("Steps")).toStrictEqual(["Cook fish", "Light a fire", "Chop wood"]);
});

usesStory.it("a divider is a row that others cross", [], function* (page) {
	yield* page.presses("Move Feast");
	yield* page.typesKey("Home");
	yield* page.presses("Move Feast");
	expect(page.rows("Eating order")).toStrictEqual(["Feast", "Bread", "Soup", "Saving for later"]);
});

it(
	"an order that waits for the one before it is saved also when the person has left the list",
	[
		draws(
			(h, has) =>
				!has("the person leaves")
				&& SortableList(h, "Steps", ["a", "b", "c"], { id: String, name: String, runs: (slugs) => send(api.descriptors.reorder, { slugs }) }, String),
		),
	],
	function* (page) {
		page.serverHolds();
		for (const name of ["Move a", "Move b", "Move c", "Move b"]) {
			yield* page.presses(name);
		}
		yield* page.happens("the person leaves");
		yield* page.serverAnswers();
		expect(page.calls().map(([, input]) => input)).toStrictEqual([{ slugs: ["b", "a", "c"] }, { slugs: ["c", "b", "a"] }]);
	},
);

it(
	"a sheet does not follow the finger that holds a grip",
	[
		draws((h) =>
			Dialog(h, "Order", { button: Button(h, "Edit") }, () => [
				SortableList(h, "Meals", ["Soup"], { id: String, name: String, onPick: (all) => says(all.join()) }, (meal) => meal),
			]),
		),
	],
	function* (page) {
		yield* page.presses("Edit");
		expect(page.exists("[data-swipe-ignore][aria-label='Move Soup']")).toBe(true);
	},
);
