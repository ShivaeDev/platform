import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { installedLockfile, lockfileNeverInstalled, lockfileUpgradedAfterInstall } from "#test/installedLockfile.ts";
import { packageScripts, stagedPreCommit } from "#test/linkedWorktree.ts";
import { FAST_RUN } from "#test/runs.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { logs } from "#testing/adapters/hookRepository.ts";

const STALE = "quality: dependencies are out of date: run pnpm install.";
const AFTER = "so the installed tools may not be the ones the lockfile pins; run `pnpm install`, then try again.";
const DIFFERS = `${STALE}\nhelp: node_modules/.pnpm/lock.yaml differs from pnpm-lock.yaml, ${AFTER}\n`;
const TYPECHECK = { typecheck: logs("typechecked") };

checkoutStory.it(
	"quality hooks pre-commit stops with how to reinstall before it lints or runs a script when node_modules was installed from an older pnpm-lock.yaml",
	[packageScripts(TYPECHECK), lockfileUpgradedAfterInstall()],
	function* ({ outcome, reported, runs, scriptLog, stderr }) {
		yield* runs("hooks", "pre-commit");

		yield* outcomes([
			["exit", () => outcome(), "invalid"],
			["error", () => stderr(), DIFFERS],
			["report", () => reported(), []],
			["script log", () => scriptLog(), []],
		]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"quality hooks pre-commit with preCommit staged stops with how to reinstall before it runs Biome when node_modules was installed from an older pnpm-lock.yaml",
	[stagedPreCommit(), lockfileUpgradedAfterInstall()],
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
	"quality hooks pre-commit lints and runs its scripts when node_modules was installed from the current pnpm-lock.yaml",
	[packageScripts(TYPECHECK), installedLockfile()],
	function* ({ outcome, reported, runs, scriptLog }) {
		yield* runs("hooks", "pre-commit");

		yield* outcomes([
			["exit", () => outcome(), "passed"],
			["report", () => reported(), ["quality: passed. 1 source file checked.", FAST_RUN, "quality: running `npm run typecheck`"]],
			["script log", () => scriptLog(), ["typechecked"]],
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
