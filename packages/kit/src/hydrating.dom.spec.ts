import { expect } from "vitest";
import { servedStory } from "#test/servedStory.ts";

servedStory.it("the browser takes over a page that the server drew with an open dialog, and its controls work", [], function* (page) {
	yield* page.browserTakesOver();
	expect([page.failures(), page.isWhatTheServerSent(), page.open()]).toStrictEqual([[], true, ["Welcome"]]);
	yield* page.presses("Start");
	expect(page.open()).toStrictEqual([]);
	yield* page.presses("Drop", 1);
	yield* page.presses("Yes");
	expect([page.open(), page.calls(), page.told()]).toStrictEqual([[], [["queue.remove", { id: "b" }]], "started,b"]);
});

servedStory.it("what somebody types before the browser took over stays, and is looked for", [], function* (page) {
	yield* page.types("Zone", "yor");
	yield* page.browserTakesOver();
	expect([page.value({ label: "Zone" }), page.options()]).toStrictEqual(["yor", ["New York"]]);
});

servedStory.it("a list that the server drew is sorted in the browser, with the section that was open", [], function* (page) {
	yield* page.browserTakesOver();
	yield* page.presses("Start");
	yield* page.presses("Move x");
	yield* page.presses("Move y");
	expect([page.failures(), page.told(), page.exists("li:last-child details[open]")]).toStrictEqual([[], "started,yx", true]);
});
