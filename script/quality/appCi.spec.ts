import { CLI_EXIT } from "@shivaedev/quality/testing/adapters/cli.ts";
import { withMatchers } from "@shivaedev/quality/testing/assertThat.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appCi, failingTest } from "#quality/test-support/appCi.ts";

const CHECKS = ["lint", "typecheck", "build", "test"];

appCi.it(
	"an application's gate checks its peers, then runs its lint, types, build and tests, and writes no coverage report",
	[],
	function* ({ checks, coverage, runsCi }) {
		yield* withMatchers((expect) =>
			outcomes([
				["gate", () => runsCi(), { exitCode: CLI_EXIT.passed, output: expect.stringContaining("pnpm peers check") }],
				["checks", () => checks(), CHECKS],
				["coverage", () => coverage("lcov.info"), "no report"],
			]),
		);
	},
);

appCi.it(
	"an application's gate with --coverage reports the coverage and the failure of its one test run, and fails",
	[failingTest],
	function* ({ checks, coverage, runsCi }) {
		yield* withMatchers((expect) =>
			outcomes([
				["gate", () => runsCi("--coverage"), { exitCode: CLI_EXIT.rejected }],
				["checks", () => checks(), CHECKS],
				["covered file", () => coverage("lcov.info"), expect.stringMatching(/^(?:TN:\n)?SF:src\/double\.ts\n(?![\s\S]*SF:)/u)],
				["test report", () => coverage("junit.xml"), expect.stringMatching(/failures="1"[\s\S]*name="measures doubling"/u)],
			]),
		);
	},
);
