import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { listStory } from "#test/listStory.ts";

listStory.it("a page says that it loads, that it failed and that there is nothing yet, each in one place", [], function* ({ presses, settle, text }) {
	yield* settle();
	yield* outcomes([["a screen reader waits for", () => text("[role=status]"), "Loading your notes…"]]);

	yield* presses("The server is away");
	yield* outcomes([
		["the heading", () => text("h1"), "Your notes"],
		["a screen reader is told", () => text("[role=alert]"), "The notes did not load"],
	]);

	yield* presses("The server answers");
	yield* outcomes([
		["the heading", () => text(".kit-state-title"), "No notes yet"],
		["what to do", () => text(".kit-state-actions"), "Write one"],
	]);
});

listStory.it("while another try runs, the focus stays on Try again and a second press does nothing", [], function* ({ focused, presses, text }) {
	yield* presses("The server is away");
	yield* presses("Try again");
	yield* presses("Try again");
	yield* outcomes([
		["the focus", focused, "Try again"],
		["asked for", () => text("output"), "1 tries"],
	]);
});
