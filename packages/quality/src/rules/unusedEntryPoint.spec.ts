import { unusedCode } from "#rules/unusedCode.ts";
import { ruleStory } from "#test/ruleStory.ts";
import { unusedShellEntryPoint, unusedTestStoryEntryPoint } from "#test/unusedEntryPoint.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"code/unused accepts every piece the platform shell delivers and still reports an abandoned file that imports one",
	[unusedShellEntryPoint()],
	function* ({ check }) {
		const findings = yield* check(unusedCode);

		yield* assertThat(
			findings.map(({ file, subject }) => ({ file, subject })),
			(actual) => actual.toEqual([{ file: "apps/app/src/abandoned.ts", subject: "files:apps/app/src/abandoned.ts" }]),
		);
	},
);

ruleStory.it(
	"code/unused follows the app's tooling imports through test-story and keeps a piece that only an abandoned file imports visible",
	[unusedTestStoryEntryPoint()],
	function* ({ check }) {
		const findings = yield* check(unusedCode);

		yield* assertThat(
			findings.map(({ file, subject }) => ({ file, subject })),
			(actual) =>
				actual.toEqual([
					{ file: "apps/app/scripts/abandoned.ts", subject: "files:apps/app/scripts/abandoned.ts" },
					{ file: "packages/test-story/package.json", subject: "dependencies:@shivaedev/unused-piece" },
				]),
		);
	},
);
