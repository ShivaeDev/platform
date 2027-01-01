import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciEnvironment, installed, oneWorker, unitFiles, vitestProjectsStory } from "#test/vitestProjectsStory.ts";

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

const DOM_TEST = {
	content:
		'import { expect, it } from "vitest";\nit("shows a label", () => {\n\tdocument.body.textContent = "Total";\n\texpect(document.body.textContent).toBe("Total");\n\texpect(globalThis.Request).not.toBe(window.Request);\n});\n',
	path: "src/label.dom.test.ts",
};

vitestProjectsStory.it(
	"a CI run shows what passing tests print, and gives a DOM test a page beside Node's own Request",
	[
		oneWorker,
		ciEnvironment("true"),
		installed("@shivaedev/test-story"),
		unitFiles([...SHARED, DOM_TEST], "two tests that share a module, and a DOM test"),
	],
	function* ({ answers, output, runsTests }) {
		yield* runsTests();

		yield* outcomes([
			["output of a passing test, on modules that test files share", () => output(), expect.stringContaining("files seen: 2")],
			["DOM test", () => answers(), expect.objectContaining({ "shows a label": "passed" })],
		]);
	},
);

vitestProjectsStory.it(
	"outside CI, the output counts a passing test but hides what it prints",
	[ciEnvironment("")],
	function* ({ output, runsTests }) {
		yield* runsTests();

		yield* outcomes([
			["what the test prints", () => output(), expect.not.stringContaining("diagnostic from a passing test")],
			["count", () => output(), expect.stringContaining("1 passed")],
		]);
	},
);

vitestProjectsStory.it(
	"a test without a page that reaches a component says which file imports it and how to fix that, and so does one with JSX",
	[
		unitFiles(
			[
				{ content: "export const App = () => null;\n", path: "src/App.tsx" },
				{ content: 'import { App } from "./App.tsx";\nexport const opens = App;\n', path: "src/kit.ts" },
				{ content: `import "./kit.ts";\n${PASSES}`, path: "src/totals.spec.ts" },
				{ content: PASSES, path: "src/orders.spec.tsx" },
				{ content: 'export * from "../App.tsx";\n', path: "src/generated/screens.ts" },
				{ content: 'import "./generated/screens.ts";\n', path: "src/app.ts" },
				{ content: 'import "../app.ts";\n', path: "src/test-support/page.ts" },
				{ content: `import "./test-support/page.ts";\n${PASSES}`, path: "src/app.spec.ts" },
				{
					content:
						'import { it } from "vitest";\nconst address = import.meta.resolve("./theme.css");\nit("knows where the theme is", () => console.log(address));\n',
					path: "src/theme.spec.ts",
				},
				{ content: "a { color: red }\n", path: "src/theme.css" },
			],
			"a kit imports a component, and a test without .dom in its name uses the kit",
		),
	],
	function* ({ output, runsTests }) {
		yield* runsTests();

		yield* outcomes([
			[
				"report",
				() => output(),
				expect.stringContaining("src/kit.ts imports ./App.tsx, which needs a page, and this test runs without one. Put .dom"),
			],
			[
				"report of an import through a kit, the app and a generated file",
				() => output(),
				expect.stringContaining("src/test-support/page.ts imports ../app.ts, which needs a page, and this test runs without one. Put .dom"),
			],
			[
				"way through it",
				() => output(),
				expect.stringContaining("src/app.spec.ts > src/test-support/page.ts > src/app.ts > src/generated/screens.ts > src/App.tsx"),
			],
		]);
	},
);
