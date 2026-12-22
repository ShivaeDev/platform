import { expect } from "vitest";
import { bareApp, saved } from "#test/bare-notices/story.tsx";

bareApp.it("an app that gives up its registry as it leaves the page takes its notices with it", [saved], function* ({ leaves, text }) {
	expect(yield* text()).toContain("Saved");

	yield* leaves();

	expect(yield* text()).toBe("");
});
