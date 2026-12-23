import { unusedCode } from "#rules/unusedCode.ts";
import { ruleStory } from "#test/ruleStory.ts";
import { unusedApplication } from "#test/unusedApplication.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"a plain app's migrations, shadcn imports, CSS dependencies, peers and test support are used, and an unused file, dependency, kit file and kit export are reported",
	unusedApplication(),
	function* ({ check, findings }) {
		yield* check(unusedCode);

		yield* assertThat(
			(yield* findings()).map(({ file, subject }) => ({ file, subject })),
			(actual) =>
				actual.toEqual([
					{ file: "package.json", subject: "dependencies:unused-tool" },
					{ file: "src/abandoned.ts", subject: "files:src/abandoned.ts" },
					{ file: "src/test-support/abandonedKit.ts", subject: "files:src/test-support/abandonedKit.ts" },
					{ file: "src/test-support/helper.ts", subject: "exports:unusedVerb" },
				]),
		);
	},
);
