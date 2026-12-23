import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"code/unused names a catalog entry that no package references",
	[
		repositoryHas(
			{ content: '{"name":"fixture","private":true,"type":"module"}', path: "package.json" },
			{
				content: `packages: ["packages/*"]
catalog:
  left-pad: 1.3.0
  right-pad: 1.0.1
catalogs:
  legacy:
    left-pad: 1.0.0
`,
				path: "pnpm-workspace.yaml",
			},
			{
				content: '{"name":"app","private":true,"type":"module","exports":{"./start.ts":"./src/start.ts"},"dependencies":{"left-pad":"catalog:"}}',
				path: "packages/app/package.json",
			},
			{ content: 'import leftPad from "left-pad";\nleftPad("a", 2);\n', path: "packages/app/src/start.ts" },
		),
	],
	function* ({ check, findings }) {
		yield* check(unusedCode);

		yield* assertThat(
			(yield* findings()).map(({ file, line, subject }) => ({ file, line, subject })),
			(actual) =>
				actual.toEqual([
					{ file: "pnpm-workspace.yaml", line: 4, subject: "catalog:right-pad" },
					{ file: "pnpm-workspace.yaml", line: 7, subject: "catalog:left-pad" },
				]),
		);
	},
);
