import { noJsdoc } from "#rules/comments/noJsdoc.ts";
import { VITEST_ENVIRONMENT } from "#test/pragmas.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"comments/no-jsdoc reports every JSDoc block at its first line",
	[repositoryHas({ content: "/** Adds. */\nexport const add = 1;\n/**\n * Subtracts.\n */\nexport const sub = 2;\n", path: "src/a.ts" })],
	function* ({ check }) {
		const findings = yield* check(noJsdoc);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{ file: "src/a.ts", line: 1, message: "JSDoc block." },
				{ file: "src/a.ts", line: 3, message: "JSDoc block." },
			]),
		);
	},
);

ruleStory.it(
	"comments/no-jsdoc reports tool pragmas",
	[repositoryHas({ content: `/** ${VITEST_ENVIRONMENT} happy-dom */\n/** @jsxImportSource preact */\n`, path: "src/a.ts" })],
	function* ({ check, locations }) {
		yield* check(noJsdoc);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/a.ts:1", "src/a.ts:2"]));
	},
);

const accepted = [
	["line comments and plain block comments", "// line\n/* block */\n"],
	["an empty /**/ block", "/**/\n"],
	["directives written as docblocks", "export const a = /** @__PURE__ */ make();\n/** @ts-expect-error A wrong type. */\n"],
] as const;

for (const [comments, content] of accepted) {
	ruleStory.it(`comments/no-jsdoc accepts ${comments}`, [repositoryHas({ content, path: "src/a.ts" })], function* ({ check }) {
		yield* assertThat(yield* check(noJsdoc), (actual) => actual.toEqual([]));
	});
}
