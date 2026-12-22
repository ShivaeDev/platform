import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { linkedWorktree, ownHook, projectIn } from "#test/linkedWorktree.ts";
import { qualityInstalled, repositoryStory } from "#test/repositoryStory.ts";

checkoutStory.it(
	"quality setup installs the pre-commit hook, also from a linked worktree",
	[linkedWorktree("feature")],
	function* ({ hook, outcome, runsIn }) {
		yield* runsIn("feature", "setup");

		yield* outcomes([
			["setup", () => outcome(), "passed"],
			["hook", () => hook(), "quality's"],
		]);
	},
);

checkoutStory.it(
	"quality setup in an application inside another repository passes and leaves that repository without a hook",
	[projectIn("application")],
	function* ({ hook, outcome, runs }) {
		yield* runs("setup");

		yield* outcomes([
			["setup", () => outcome(), "passed"],
			["the other repository's hook", () => hook(), "none"],
		]);
	},
);

checkoutStory.it(
	"quality setup keeps a pre-commit hook that is not Quality's",
	[ownHook("#!/bin/sh\nmake check\n")],
	function* ({ hook, outcome, runs }) {
		yield* runs("setup");

		yield* outcomes([
			["setup", () => outcome(), "passed"],
			["hook", () => hook(), "another"],
		]);
	},
);

repositoryStory.it("quality setup passes in an application that is not in a repository yet", [qualityInstalled()], function* ({ outcome, runs }) {
	yield* runs("setup");

	yield* outcomes([["setup", () => outcome(), "passed"]]);
});
