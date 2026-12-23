import { maxLines } from "#rules/maxLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { lines } from "#testing/adapters/tree.ts";
import { assertThat } from "#testing/assertThat.ts";

const LENGTHS = {
	"e2e/flow.ts": 151,
	"packages/fixture/src/backend.ts": 300,
	"packages/shop/src/backend.ts": 168,
	"packages/shop/src/contract.d.ts": 400,
	"packages/shop/src/full.ts": 150,
	"packages/shop/src/module.d.mts": 400,
	"packages/shop/src/orders.spec.tsx": 301,
	"packages/shop/src/orders.test.ts": 300,
	"packages/shop/src/test-support/backends/harness.ts": 301,
	"packages/shop/src/test-support/shop.ts": 300,
	"test/support.ts": 151,
};

ruleStory.it(
	"a source file may have 150 lines; tests, their kits and a package that only tests import may have 300, and declaration files have no limit",
	[
		repositoryHas(
			...Object.entries(LENGTHS).map(([path, count]) => ({ content: lines(count), path })),
			{ content: '{ "workspaces": ["packages/*"] }', path: "package.json" },
			{ content: '{ "name": "shop" }', path: "packages/shop/package.json" },
			{ content: '{ "name": "fixture", "private": true }', path: "packages/fixture/package.json" },
			{ content: 'import "../../fixture/src/backend.ts";\n', path: "packages/shop/src/checkout.spec.ts" },
			{ content: `${lines(150)}export const last = 1;`, path: "src/noLastNewline.ts" },
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(maxLines), (actual) =>
			actual.toEqual([
				{ count: 1, file: "e2e/flow.ts", message: "151 lines exceeds the 150-line limit.", threshold: 150 },
				{ count: 18, file: "packages/shop/src/backend.ts", message: "168 lines exceeds the 150-line limit.", threshold: 150 },
				{ count: 1, file: "packages/shop/src/orders.spec.tsx", message: "301 lines exceeds the 300-line limit.", threshold: 300 },
				{ count: 1, file: "packages/shop/src/test-support/backends/harness.ts", message: "301 lines exceeds the 300-line limit.", threshold: 300 },
				{ count: 1, file: "src/noLastNewline.ts", message: "151 lines exceeds the 150-line limit.", threshold: 150 },
				{ count: 1, file: "test/support.ts", message: "151 lines exceeds the 150-line limit.", threshold: 150 },
			]),
		);
	},
);

ruleStory.it(
	"a repository may lower both limits, but neither raise them nor say which files are tests",
	[repositoryHas({ content: lines(101), path: "src/a.ts" }, { content: lines(121), path: "src/a.test.ts" })],
	function* ({ check, messages, optionIssues }) {
		yield* check(maxLines, { source: 100, test: 120 });

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual(["121 lines exceeds the 120-line limit.", "101 lines exceeds the 100-line limit."]),
		);
		yield* assertThat(yield* optionIssues(maxLines, { source: 151, test: 301, testFiles: ["src/**"] }), (actual) =>
			actual.toEqual([
				"testFiles: Expected no excess property",
				"source: Expected a value less than or equal to 150",
				"test: Expected a value less than or equal to 300",
			]),
		);
	},
);
