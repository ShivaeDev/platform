import { expect } from "@effect/vitest";
import { REFUSED_TRAIT_STORIES } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it("a trait in the middle of a story is refused at its own line", [], function* ({ failedAt, outcome, run }) {
	yield* run("refusedTraitStories");

	const refusal = yield* outcome("Bakery Story: refuses a mid-story trait at its own line");
	expect(refusal).toContain('the trait "the baker has 4 balls of dough" refused to set up the bakery: the bowls hold only 3');
	expect(refusal).toContain("1m a loaf comes out of the oven\n✗        the baker has 4 balls of dough\n");
	expect(yield* failedAt("Bakery Story: refuses a mid-story trait at its own line")).toBe(`${REFUSED_TRAIT_STORIES}:5:22`);
});
