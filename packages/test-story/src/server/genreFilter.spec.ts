import { expect } from "vitest";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it("runs only one genre's stories when a run filters by its name", [], function* ({ results, run }) {
	yield* run("genreStories", { testNamePattern: "Mill Story: " });

	expect(yield* results()).toStrictEqual(["Bakery Story: lights the oven: skipped", "Mill Story: turns the sails: passed"]);
});
