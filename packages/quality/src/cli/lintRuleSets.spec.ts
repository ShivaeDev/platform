import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { DEEP_FINDINGS, FAST_FINDINGS, lintedPackages } from "#test/lintedPackages.ts";
import { effectInstalled, environmentSets, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const WORKSPACE = [qualityInstalled(), effectInstalled(), repositoryHas(...lintedPackages)];
const DEEP_CHECKS =
	"7 deep checks (biome scanner half, effect/adapter-bridges, effect/boundary typed half, effect/service-parameters, local/days, local/notes reviews, suppressions/no-double-cast typed half)";

function reported(report: string, findings: readonly string[]): readonly string[] {
	return findings.filter((finding) => report.includes(finding));
}

repositoryStory.it(
	"a local lint reports what the fast checks find, names the deep checks it left to CI with the command that runs them, and passes beside their recorded debt",
	WORKSPACE,
	function* ({ outcome, reads, runs, stderr, stdout }) {
		const { stdout: report } = yield* runs("lint", "--config", "quality.config.ts");
		yield* outcomes([
			["fast findings", () => Effect.succeed(reported(report, FAST_FINDINGS)), FAST_FINDINGS],
			["deep findings", () => Effect.succeed(reported(report, DEEP_FINDINGS)), []],
			[
				"closing line",
				() => Effect.succeed(report.trimEnd().split("\n").at(-1)),
				`quality: fast run skipped ${DEEP_CHECKS}; CI runs them. Run \`quality lint --full --config quality.config.ts\` to check now.`,
			],
		]);

		yield* runs("baseline", "write");
		yield* runs("lint");
		yield* withMatchers((expect) =>
			outcomes([
				[
					"recorded debt of a deep check",
					() => reads("packages/alpha/quality-baseline.jsonl"),
					expect.stringContaining('{"path":"packages/alpha/src/stop.ts","rule":"effect/boundary","count":1,"deep":1}'),
				],
				["lint beside the debt", () => outcome(), "passed"],
				["stale or loose entries", () => stdout(), expect.not.stringContaining("quality-baseline.jsonl")],
				["errors", () => stderr(), ""],
			]),
		);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"a lint in CI reports what the deep checks find too, and names them",
	[...WORKSPACE, environmentSets({ "CI": "true" })],
	function* ({ runs }) {
		const { stdout: report } = yield* runs("lint");

		yield* outcomes([
			["fast findings", () => Effect.succeed(reported(report, FAST_FINDINGS)), FAST_FINDINGS],
			["deep findings", () => Effect.succeed(reported(report, DEEP_FINDINGS)), DEEP_FINDINGS],
			["closing line", () => Effect.succeed(report.trimEnd().split("\n").at(-1)), `quality: full run ran ${DEEP_CHECKS}.`],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"an author who repairs one rule's findings checks that rule alone, and the lint says that it was not the whole gate",
	WORKSPACE,
	function* ({ outcome, runs, stdout, writes }) {
		const { stdout: report } = yield* runs("lint", "--rule", "effect/boundary", "--rule", "local/days");
		yield* outcomes([
			[
				"findings of the named rules, deep ones included",
				() => Effect.succeed(reported(report, [...FAST_FINDINGS, ...DEEP_FINDINGS])),
				[...FAST_FINDINGS, ...DEEP_FINDINGS].filter((finding) => /(?:fail|stop|guard|settle|due)\.ts:/u.test(finding)),
			],
			[
				"closing line",
				() => Effect.succeed(report.trimEnd().split("\n").at(-1)),
				"quality: checked only effect/boundary, local/days, not the whole gate.",
			],
		]);

		yield* runs("baseline", "write");
		yield* writes({ content: 'export const due = "Monday";\n', path: "packages/alpha/src/due.ts" });
		yield* runs("lint", "--rule", "local/days");
		yield* withMatchers((expect) =>
			outcomes([
				["lint after the repair", () => outcome(), "passed"],
				["entries of other rules", () => stdout(), expect.not.stringContaining("effect/")],
			]),
		);
	},
	CLI_TIMEOUT,
);
