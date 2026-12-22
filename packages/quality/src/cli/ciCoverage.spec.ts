import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciApplication } from "#test/ciApplication.ts";
import { qualityInstalled, repositoryHas, repositoryStory, vitestInstalled } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const VITEST = "node --conditions=@shivaedev/source node_modules/vitest/vitest.mjs run --configLoader=native";

const FAILING_TEST = {
	content: 'import { expect, it } from "vitest";\nimport { double } from "./double.ts";\nit("measures doubling", () => expect(double(3)).toBe(7));\n',
	path: "src/double.test.ts",
};

repositoryStory.it(
	"quality ci --coverage rejects an application whose test fails, and still reports the sources its tests ran and the failed test with its file",
	[
		qualityInstalled(),
		vitestInstalled(),
		repositoryHas(
			ciApplication({ test: VITEST }),
			{ content: "export const double = (value: number) => value * 2;\n", path: "src/double.ts" },
			FAILING_TEST,
			{
				content:
					'import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";\nexport default { test: testProjects({ coverage: { enabled: false } }) };\n',
				path: "vitest.config.ts",
			},
		),
	],
	function* ({ outcome, reads, runs, stdout }) {
		yield* runs("ci", "--coverage");

		yield* withMatchers((expect) =>
			outcomes([
				["exit", () => outcome(), "rejected"],
				["test runs", () => reads("steps.txt"), "lint\ntypecheck\nbuild\ntest\n"],
				["the build's arguments", () => stdout(), expect.stringContaining("quality: running `pnpm run build`\n")],
				["covered sources", () => reads("coverage/lcov.info"), expect.stringMatching(/^(?:TN:\n)?SF:src\/double\.ts\n(?![\s\S]*SF:)/u)],
				[
					"test report",
					() => reads("coverage/junit.xml"),
					expect.stringMatching(/<testcase\b(?=[^>]*name="measures doubling")(?=[^>]*file="src\/double\.test\.ts")[^>]*>\s*<failure\b/u),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);
