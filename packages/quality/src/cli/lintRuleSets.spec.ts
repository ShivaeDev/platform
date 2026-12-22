import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { DEEP_FINDINGS, FAST_FINDINGS, lintedPackages } from "#test/lintedPackages.ts";
import { debtRecorded, effectInstalled, environmentSets, lintRunStory, repositoryHas } from "#test/lintRuns.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const WORKSPACE = [effectInstalled(), repositoryHas(...lintedPackages)];
const DEEP_CHECKS =
	"7 deep checks (biome scanner half, effect/adapter-bridges, effect/boundary typed half, effect/service-parameters, local/days, local/notes reviews, suppressions/no-double-cast typed half)";

lintRunStory.it(
	"a local lint reports what the fast checks find, builds one program per package without preparing a deep check, and closes with the deep checks it left out and the command that runs them with the same config",
	WORKSPACE,
	function* ({ lastLine, lints, reported, spanCount }) {
		yield* lints("--config", "quality.config.ts");

		yield* outcomes([
			["fast findings", () => reported(FAST_FINDINGS), FAST_FINDINGS],
			["deep findings", () => reported(DEEP_FINDINGS), []],
			["programs built", () => spanCount("Compiler.packageProgram"), 2],
			["service parameter preparations", () => spanCount("Services.serviceParameterCheck"), 0],
			["typed cast preparations", () => spanCount("Suppressions.typedCastCheck"), 0],
			[
				"closing line",
				() => lastLine(),
				`quality: fast run skipped ${DEEP_CHECKS}; CI runs them. Run \`quality lint --full --config quality.config.ts\` to check now.`,
			],
		]);
	},
	CLI_TIMEOUT,
);

lintRunStory.it(
	"a lint in CI reports what the deep checks find too, still builds one program per package, and closes with the deep checks it ran",
	[...WORKSPACE, environmentSets({ "CI": "true" })],
	function* ({ lastLine, lints, reported, spanCount }) {
		yield* lints();

		yield* outcomes([
			["fast findings", () => reported(FAST_FINDINGS), FAST_FINDINGS],
			["deep findings", () => reported(DEEP_FINDINGS), DEEP_FINDINGS],
			["programs built", () => spanCount("Compiler.packageProgram"), 2],
			["closing line", () => lastLine(), `quality: full run ran ${DEEP_CHECKS}.`],
		]);
	},
	CLI_TIMEOUT,
);

lintRunStory.it(
	"a local lint passes beside recorded debt of the deep checks and calls none of it stale or loose",
	[...WORKSPACE, debtRecorded()],
	function* ({ lints, outcome, reads, report }) {
		const recorded = yield* reads("packages/alpha/quality-baseline.jsonl");
		expect(recorded).toContain('{"path":"packages/alpha/src/store.ts","rule":"effect/service-parameters","count":1}');
		expect(recorded).toContain('{"path":"packages/alpha/src/stop.ts","rule":"effect/boundary","count":1,"deep":1}');

		yield* lints();

		yield* outcomes([
			["outcome", () => outcome(), "passed"],
			["report", () => report(), expect.not.stringContaining("quality-baseline.jsonl")],
		]);
	},
	CLI_TIMEOUT,
);
