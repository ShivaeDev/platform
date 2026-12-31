import { expect } from "vitest";
import { servedStory } from "#test/servedStory.ts";

servedStory.it("the browser takes over a page that the server drew with an open dialog, and its controls work", [], function* (page) {
	expect([page.failures(), page.isWhatTheServerSent(), page.open()]).toStrictEqual([[], true, ["Welcome"]]);
	yield* page.presses("Start");
	expect(page.open()).toStrictEqual([]);
	yield* page.presses("Drop", 1);
	yield* page.presses("Yes");
	expect([page.open(), page.calls(), page.told()]).toStrictEqual([[], [["queue.remove", { id: "b" }]], "started,b"]);
});
