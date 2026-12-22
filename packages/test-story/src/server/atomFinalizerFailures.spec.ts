import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it("a story fails when one of its atoms logs an unhandled error as it closes", [], function* ({ outcome, run }) {
	yield* run("atomFinalizerStories");

	const failure = yield* outcome("Lantern Story: an atom finalizer reads its disposed registry");
	expect(failure).toContain("registry is disposed");
	expect(failure).toContain("help: an atom's finalizer failed, most often by reading an atom after its registry was disposed.");
	yield* outcomes([
		["the logged error", failure, expect.stringContaining('The story logged "Unhandled error in atom finalizer" once; the first:')],
		[
			"a kit that spies on console.log",
			() => outcome("Watched Lantern Story: an atom finalizer reads its disposed registry while the kit spies on console.log"),
			expect.stringContaining('The story logged "Unhandled error in atom finalizer" once; the first:'),
		],
		["a quiet finalizer", () => outcome("Lantern Story: an atom finalizer reads nothing"), "passed"],
	]);
});
