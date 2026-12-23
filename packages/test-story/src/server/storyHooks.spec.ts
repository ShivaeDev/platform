import { expect } from "vitest";
import { lazyVerbStory } from "#test/lazyVerbStory.ts";
import { pinnedKit } from "#test/pinnedKit.ts";
import { storyRunner } from "#test/storyRunner.ts";

const GENERATOR_HOOKS = ["enter", "engine", "trait", "after", "body", "exit", "after closed", "trait closed", "engine closed"];

storyRunner.it("a story's hooks open in order and close in reverse, whether it passes or fails", [], function* ({ lifetime, run }) {
	yield* run("lifetimeStories");

	expect(yield* lifetime()).toStrictEqual([
		...GENERATOR_HOOKS,
		...GENERATOR_HOOKS,
		"create",
		"trait",
		"after",
		"body",
		"after closed",
		"trait closed",
		"create closed",
	]);
});

pinnedKit.it(
	"every hook of a pinned kit runs on the test clock when the story asks for it",
	[],
	function* ({ clockReadings, stepsOnce }) {
		yield* stepsOnce();

		expect(clockReadings()).toStrictEqual([
			"create at 1970-01-01T00:00:00.000Z",
			"after at 1970-01-01T00:00:00.000Z",
			"step at 1970-01-01T00:00:00.000Z",
		]);
	},
	{ clock: "test" },
);

lazyVerbStory.it("a verb getter is read when the story reads it, and each time", [], (verbs) => {
	expect(verbs.getterReads()).toBe(0);
	verbs.setCount(7);
	expect(verbs.count).toBe(7);

	verbs.setCount(9);

	expect(verbs.count).toBe(9);
});
