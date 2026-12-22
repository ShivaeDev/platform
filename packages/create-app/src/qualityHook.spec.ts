import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";
import { enclosingRepository, generated, installedPackageManager, qualityGateExits } from "#test/traits.ts";

const SETUP_TIMEOUT = 120_000;
const STAGED_FOR_THE_GATE = expect.arrayContaining(["package.json", "pnpm-lock.yaml", "src/server/server.ts"]);

application.it(
	"create-app formats and prunes the baseline before the initial commit, a Quality hook that fails with exit 7 stops that commit, and create-app names the failed commit and where the files remain",
	[qualityGateExits(7), installedPackageManager],
	function* ({ answer, commits, createApp, qualityCalls, qualityGateSaw }) {
		yield* createApp("my-app");

		yield* outcomes([
			[
				"answer",
				() => answer(),
				"create-app: git commit -m 'Initialize a generated app' failed (exit 1). The generated files remain in <workspace>/my-app.",
			],
			["Quality calls in order", () => qualityCalls(), ["pnpm run format", "pnpm baseline prune", "quality hooks pre-commit"]],
			["commits", () => commits(), []],
			["the gate saw staged", () => qualityGateSaw(), STAGED_FOR_THE_GATE],
		]);
	},
	SETUP_TIMEOUT,
);

application.it(
	"pnpm run setup, the retry create-app suggests, succeeds again on an installed app and keeps Quality's hook",
	[qualityGateExits(0), installedPackageManager, generated("my-app")],
	function* ({ pnpm, preCommitHook, scriptResult }) {
		expect(yield* preCommitHook()).toBe("Quality's hook");

		yield* pnpm("run", "setup");

		yield* outcomes([
			["pnpm run setup", () => scriptResult(), "passed"],
			["pre-commit hook", () => preCommitHook(), "Quality's hook"],
		]);
	},
	SETUP_TIMEOUT,
);

application.it(
	"inside an enclosing repository, create-app still installs my-app but installs no hook into that repository",
	[qualityGateExits(0), installedPackageManager, enclosingRepository],
	function* ({ answer, createApp, enclosingHook, exists }) {
		yield* createApp("my-app");

		yield* outcomes([
			["answer", () => answer(), "created"],
			["enclosing pre-commit hook", () => enclosingHook(), "no hook"],
			["node_modules", () => exists("node_modules"), true],
		]);
	},
	SETUP_TIMEOUT,
);
