import { expect } from "vitest";
import { ATOM_FINALIZER_STORIES, rerun } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a story whose atom finalizer logs an unhandled error fails with the logged error and a help line",
	[],
	function* ({ outcome, runStory }) {
		const name = "Lantern Story: an atom finalizer reads its disposed registry";

		yield* runStory("atomFinalizerStories", name);

		const failure = yield* outcome();
		expect(failure).toContain('The story logged "Unhandled error in atom finalizer" once; the first:');
		expect(failure).toContain("registry is disposed");
		expect(failure).toContain("help: an atom's finalizer failed, most often by reading an atom after its registry was disposed.");
		expect(failure).toContain(rerun(name, ATOM_FINALIZER_STORIES));
	},
);

storyRunner.it("a story whose atom finalizers succeed passes", [], function* ({ outcome, runStory }) {
	yield* runStory("atomFinalizerStories", "Lantern Story: an atom finalizer reads nothing");

	expect(yield* outcome()).toBe("passed");
});

storyRunner.it(
	"a story whose kit also spies on console.log still fails on an atom finalizer's unhandled error",
	[],
	function* ({ outcome, runStory }) {
		yield* runStory(
			"atomFinalizerStories",
			"Watched Lantern Story: an atom finalizer reads its disposed registry while the kit spies on console.log",
		);

		expect(yield* outcome()).toContain('The story logged "Unhandled error in atom finalizer" once; the first:');
	},
);
