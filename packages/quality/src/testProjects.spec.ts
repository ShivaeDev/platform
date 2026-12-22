import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { configuredWith, installed, unitFiles, vitestProjectsStory } from "#test/vitestProjectsStory.ts";

const PASSES = 'import { it } from "vitest";\nit("passes", () => {});\n';

const NAMES = [
	"e2e/checkout.spec.ts",
	"src/build.heavy.spec.ts",
	"src/import.slow.test.ts",
	"src/order.test.ts",
	"src/screen.dom.spec.tsx",
	"src/total.unit.spec.ts",
	"src/total.unit.test.ts",
];
const TYPE_TESTS = ["src/order.typecheck.test.ts", "src/typecheck.test.ts"];

const DEFAULT_RUN = [
	"e2e/checkout.spec.ts in unit",
	"probe.test.ts in unit",
	"src/build.heavy.spec.ts in heavy",
	"src/order.test.ts in unit",
	"src/screen.dom.spec.tsx in dom",
	"src/total.unit.spec.ts in pure",
	"src/total.unit.test.ts in pure",
];

vitestProjectsStory.it(
	"the name of a test file picks its one project; a run leaves slow files out until they are asked for, and never takes type tests or the copies in worktrees",
	[
		unitFiles(
			[...NAMES, ...TYPE_TESTS, ...NAMES.map((path) => `.worktrees/feature/${path}`)].map((path) => ({ content: PASSES, path })),
			"the repository has a test file of every kind, and a worktree with a copy of each",
		),
	],
	function* ({ listsTests, projectFiles }) {
		yield* listsTests();
		yield* outcomes([["default run", () => projectFiles(), DEFAULT_RUN]]);

		yield* listsTests("--project=slow");
		yield* outcomes([["slow run", () => projectFiles(), ["src/import.slow.test.ts in slow"]]]);
	},
);

vitestProjectsStory.it(
	"a run with coverage reports the sources that its Node and DOM tests execute and those that no test reaches, but no fixtures, with Vitest's own coverage options",
	[
		configuredWith('{ coverage: { reporter: ["json"], reportsDirectory: "reports" } }'),
		installed("@shivaedev/test-story", "@vitest/coverage-v8"),
		unitFiles(
			[
				{ content: "export const double = (value: number) => value * 2;\n", path: "src/double.ts" },
				{ content: 'export const label = (value: number) => "Double: " + value;\n', path: "src/label.ts" },
				{ content: "export const forgotten = () => 42;\n", path: "src/forgotten.ts" },
				{ content: "export const three = () => 3;\n", path: "src/test-support/three.ts" },
				{
					content:
						'import { expect, it } from "vitest";\nimport { double } from "./double.ts";\nimport { three } from "./test-support/three.ts";\nit("doubles", () => { expect(double(three())).toBe(6); });\n',
					path: "src/double.test.ts",
				},
				{
					content:
						'import { expect, it } from "vitest";\nimport { label } from "./label.ts";\nit("labels", () => {\n\tdocument.body.textContent = label(8);\n\texpect(document.body.textContent).toBe("Double: 8");\n\texpect(globalThis.Request).not.toBe(window.Request);\n});\n',
					path: "src/label.dom.test.ts",
				},
			],
			"a Node test and a DOM test execute two of three sources",
		),
	],
	function* ({ coveredFiles, result, runsTests }) {
		yield* runsTests();

		yield* outcomes([
			["result", () => result(), "passed"],
			["coverage", () => coveredFiles("reports"), ["src/double.ts executed", "src/forgotten.ts never executed", "src/label.ts executed"]],
		]);
	},
);
