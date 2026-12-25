import { maxDepth } from "#rules/maxDepth.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SEVEN = "\t".repeat(7);

const NESTED = {
	"src/common.d.cts": `${SEVEN}\tvalue\n`,
	"src/deep.ts": `shallow
${SEVEN}allowed
${SEVEN}\ttooDeep // reported: Indentation is 8+ tabs deep. Extract a named function, component or constant.
${SEVEN}\t\tdeeper // reported
`,
	"src/module.d.mts": `${SEVEN}\tvalue\n`,
	"src/types.d.ts": `${SEVEN}\tvalue\n`,
};

ruleStory.it(
	"a line indented with more than seven tabs is reported, except in a declaration file",
	[repositoryShows(NESTED)],
	function* ({ check, marked }) {
		yield* check(maxDepth);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(NESTED));
	},
);
