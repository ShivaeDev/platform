import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { committed, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const PROJECT = "lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    devDependencies:\n      knip:\n        specifier: 6.1.0\n        version: 6.1.0\n";
const PNPM =
	"---\nlockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    packageManagerDependencies:\n      pnpm:\n        specifier: 12.25.1\n        version: 12.25.1\n";
// pnpm writes its own lockfile document ahead of the project's and copies only the project's into node_modules.
const LOCKFILE = { content: `${PNPM}\n---\n${PROJECT}`, path: "pnpm-lock.yaml" };
const INSTALLED = { content: PROJECT, path: "node_modules/.pnpm/lock.yaml" };
const OLDER_INSTALLED = { ...INSTALLED, content: PROJECT.replaceAll("6.1.0", "6.0.0") };
const REFUSAL =
	"quality: dependencies are out of date: run pnpm install.\nhelp: node_modules/.pnpm/lock.yaml differs from pnpm-lock.yaml, so the installed tools may not be the ones the lockfile pins; run `pnpm install`, then try again.\n";

repositoryStory.it(
	"the commit check and lint stop with how to reinstall while node_modules is missing or older than pnpm-lock.yaml, and run after the installation",
	[repositoryHas({ content: "node_modules/\n", path: ".gitignore" }, LOCKFILE), committed()],
	function* ({ outcome, runs, writes }) {
		yield* outcomes([
			[
				"commit check without node_modules",
				() => runs("hooks", "pre-commit"),
				{
					outcome: "invalid",
					stderr: REFUSAL.replace("node_modules/.pnpm/lock.yaml differs from pnpm-lock.yaml", "pnpm-lock.yaml exists but node_modules does not"),
					stdout: "",
				},
			],
		]);

		yield* writes(OLDER_INSTALLED);
		yield* outcomes([
			["commit check", () => runs("hooks", "pre-commit"), { outcome: "invalid", stderr: REFUSAL, stdout: "" }],
			["lint", () => runs("lint"), { outcome: "invalid", stderr: REFUSAL, stdout: "" }],
		]);

		yield* writes(INSTALLED);
		yield* runs("hooks", "pre-commit");
		yield* outcomes([["commit check after the installation", () => outcome(), "passed"]]);
	},
	CLI_TIMEOUT,
);
