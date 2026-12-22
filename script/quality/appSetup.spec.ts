import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appSetup, enclosedApp, worktreeApp } from "#quality/test-support/appSetup.ts";

appSetup.it(
	"setting up an application, also from a linked worktree, installs the hook that stops its next badly formatted commit",
	[worktreeApp],
	function* ({ commitsUnformatted, hook, setsUp }) {
		yield* outcomes([
			["setup", () => setsUp(), "passed"],
			["hook", () => hook(), "quality's"],
			["commit", () => commitsUnformatted(), "stopped by Biome"],
		]);
	},
);

appSetup.it(
	"setting up an application inside another repository or outside any leaves Git hooks alone",
	[enclosedApp],
	function* ({ hook, removesGit, setsUp }) {
		yield* outcomes([
			["setup inside another repository", () => setsUp(), "passed"],
			["the other repository's hook", () => hook(), "none"],
		]);

		yield* removesGit();

		yield* outcomes([["setup without a repository", () => setsUp(), "passed"]]);
	},
);
