import { expect } from "@effect/vitest";
import { RESTARTED_STORIES } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it("a restarted story closes both engines in reverse and reports both when it fails", [], function* ({ lifetime, outcome, run }) {
	yield* run("restartedStories");

	expect(yield* lifetime()).toStrictEqual([
		"create",
		"after",
		"create",
		"trait",
		"after",
		"body",
		"after closed",
		"trait closed",
		"create closed",
		"after closed",
		"create closed",
	]);
	const failure = yield* outcome("Bakery Story: reports both engines after a restart");
	expect(failure).toContain('"loaves":1');
	expect(failure).toContain('"loaves":2');
	expect(failure).toContain("expected 2 to be 3");
});

storyRunner.it("a trait applied in the middle of a story is refused at its own line", [], function* ({ outcome, run }) {
	yield* run("restartedStories");

	const failure = yield* outcome("Bakery Story: refuses a mid-story trait at its own line");
	expect(failure).toContain('the trait "the baker has 4 balls of dough" refused to set up the bakery: the bowls hold only 3');
	expect(failure).toContain(
		`1m a loaf comes out of the oven\n✗        the baker has 4 balls of dough\n         refused at ${RESTARTED_STORIES}:13:22`,
	);
});
