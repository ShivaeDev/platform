import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { counter, incremented } from "#test/counter.ts";
import { hookRunner } from "#test/hookRunner.ts";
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

counter.it("hooks that return an Effect build the engine with the kit's layer", [incremented], ({ count }) => {
	expect(count()).toBe(6);
});

pinnedKit.it("every hook of a pinned kit runs on the pinned clock", [], function* ({ clockReadings, stepsOnce }) {
	yield* stepsOnce();

	expect(clockReadings()).toStrictEqual(["create on the pinned clock", "after on the pinned clock", "step on the pinned clock"]);
});

pinnedKit.it(
	"every hook of a pinned kit runs on the test clock when the story asks for it",
	[],
	function* ({ clockReadings, stepsOnce }) {
		yield* stepsOnce();

		expect(clockReadings()).toStrictEqual(["create on the test clock at zero", "after on the test clock at zero", "step on the test clock at zero"]);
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

hookRunner.it("a hook runs only when the story reaches it and keeps its typed failure", [], function* ({ calls, runs, runsRefusingHook }) {
	const hook = runs();

	yield* outcomes([
		["calls before", () => calls(), 0],
		["value", () => hook, 42],
		["calls after", () => calls(), 1],
		["refusal", () => runsRefusingHook(), "failed with engine refused"],
	]);
});
