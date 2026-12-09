import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { installedLockfile, lockfileNeverInstalled, lockfileUpgradedAfterInstall } from "#test/installedLockfile.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const STALE = "quality: dependencies are out of date: run pnpm install.";
const AFTER = "so the installed tools may not be the ones the lockfile pins; run `pnpm install`, then try again.";
const DIFFERS = `${STALE}\nhelp: node_modules/.pnpm/lock.yaml differs from pnpm-lock.yaml, ${AFTER}\n`;

checkoutStory.it(
	"quality hooks pre-commit stops with how to reinstall before it runs Biome when node_modules was installed from an older pnpm-lock.yaml",
	[lockfileUpgradedAfterInstall()],
	function* ({ outcome, reported, runs, stderr }) {
		yield* runs("hooks", "pre-commit");

		yield* outcomes([
			["exit", () => outcome(), "invalid"],
			["error", () => stderr(), DIFFERS],
			["report", () => reported(), []],
		]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"quality hooks pre-commit checks the staged files with Biome when node_modules was installed from the current pnpm-lock.yaml",
	[installedLockfile()],
	function* ({ outcome, reported, runs }) {
		yield* runs("hooks", "pre-commit");

		yield* outcomes([
			["exit", () => outcome(), "passed"],
			["report", () => reported(), ["quality: checking the 0 staged files with Biome.", "quality: passed. 0 source files checked."]],
		]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"quality lint stops with how to reinstall before it lints when node_modules was installed from an older pnpm-lock.yaml",
	[lockfileUpgradedAfterInstall()],
	function* ({ outcome, reported, runs, stderr }) {
		yield* runs("lint");

		yield* outcomes([
			["exit", () => outcome(), "invalid"],
			["error", () => stderr(), DIFFERS],
			["report", () => reported(), []],
		]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"quality hooks pre-commit stops with how to install when the project has a pnpm-lock.yaml but no node_modules",
	[lockfileNeverInstalled()],
	function* ({ outcome, runs, stderr }) {
		yield* runs("hooks", "pre-commit");

		yield* outcomes([
			["exit", () => outcome(), "invalid"],
			["error", () => stderr(), `${STALE}\nhelp: pnpm-lock.yaml exists but node_modules does not, ${AFTER}\n`],
		]);
	},
	CLI_TIMEOUT,
);
