import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciEnvironment, configuredWith, installed, unitFiles, vitestProjectsStory } from "#test/vitestProjectsStory.ts";
import { withMatchers } from "#testing/assertThat.ts";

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

// Each file records itself in a module that both import, so the later one sees two when they share a worker's modules.
const SHARED = [
	{ content: "export const files: string[] = [];\n", path: "seen.ts" },
	...["first", "second"].map((name) => ({
		content: `import { it } from "vitest";\nimport { files } from "./seen.ts";\nit("records its file", () => {\n\tfiles.push(${JSON.stringify(name)});\n\tconsole.log(\`files seen: \${files.length}\`);\n});\n`,
		path: `${name}.test.ts`,
	})),
];

const COVERED = [
	{ content: "export const double = (value: number) => value * 2;\n", path: "src/double.ts" },
	{ content: 'export const label = (value: number) => "Double: " + value;\n', path: "src/label.ts" },
	{ content: "export const forgotten = () => 42;\n", path: "src/forgotten.ts" },
	{ content: "export const three = () => 3;\n", path: "src/test-support/three.ts" },
	{ content: "export const outside = () => 1;\n", path: "tools/outside.ts" },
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
];

vitestProjectsStory.it(
	"a CI run with coverage shows what passing tests print, and reports which sources the Node and DOM tests execute",
	[
		configuredWith('{ coverage: { include: ["src/**/*.ts", "tools/**/*.ts"], reporter: ["lcovonly"] }, maxWorkers: 1 }'),
		ciEnvironment("true"),
		installed("@shivaedev/test-story", "@vitest/coverage-v8"),
		unitFiles([...SHARED, ...COVERED], "tests that share a module, and a Node test and a DOM test that execute two of four sources"),
	],
	function* ({ coveredFiles, output, runsTests }) {
		yield* runsTests();

		yield* withMatchers((expect) =>
			outcomes([
				["output of a passing test, on modules that test files share", () => output(), expect.stringContaining("files seen: 2")],
				[
					"coverage",
					() => coveredFiles(),
					["src/double.ts executed", "src/forgotten.ts never executed", "src/label.ts executed", "tools/outside.ts never executed"],
				],
			]),
		);
	},
);

vitestProjectsStory.it(
	"outside CI, the output counts a passing test but hides what it prints",
	[ciEnvironment("")],
	function* ({ output, runsTests }) {
		yield* runsTests();

		yield* withMatchers((expect) =>
			outcomes([
				["what the test prints", () => output(), expect.not.stringContaining("diagnostic from a passing test")],
				["count", () => output(), expect.stringContaining("1 passed")],
			]),
		);
	},
);

const WORKERS = [
	[{}, 5],
	[{ connectionBudget: 261, connectionsPerWorker: 2 }, 130],
	[{ connectionBudget: 10, connectionsPerWorker: 14 }, 1],
	[{ connectionBudget: 84, maxWorkers: 4 }, 4],
	[{ connectionBudget: 0 }, "rejected: connectionBudget must be a positive safe integer"],
	[{ connectionsPerWorker: 1.5 }, "rejected: connectionsPerWorker must be a positive safe integer"],
	[{ maxWorkers: -1 }, "rejected: maxWorkers must be a positive safe integer"],
] as const;

vitestProjectsStory.it(
	"tests start as many workers as the database connections allow, at least one, or the number the author asks for",
	[],
	function* ({ configuredWorkers }) {
		yield* outcomes(WORKERS.map(([options, workers]) => [JSON.stringify(options), () => configuredWorkers(options), workers] as const));
	},
);
