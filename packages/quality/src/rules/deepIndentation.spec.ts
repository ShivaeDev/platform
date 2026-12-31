import { expect } from "vitest";
import { maxDepth } from "#rules/maxDepth.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const SEVEN = "\t".repeat(7);

const NESTED = {
	"src/common.d.cts": `${SEVEN}\tvalue\n`,
	"src/deep.ts": `shallow
${SEVEN}allowed
${SEVEN}\ttooDeep // reported: Indentation is 8+ tabs deep. Extract a named function, component or constant.
${SEVEN}\t\tdeeper // reported
`,
	"src/drawn.ts": `import { page } from "@shivaedev/client/ui/page.ts";
${SEVEN}\t\t\t\tallowed
${SEVEN}\t\t\t\t\ttooDeep // reported: Indentation is 12+ tabs deep.
`,
	"src/module.d.mts": `${SEVEN}\tvalue\n`,
	"src/types.d.ts": `${SEVEN}\tvalue\n`,
};

ruleStory.it(
	"a line is reported from eight tabs on, or from twelve where a page is drawn, but never in a declaration file",
	[repositoryShows(NESTED)],
	function* ({ check, marked }) {
		yield* check(maxDepth);

		expect(yield* marked()).toStrictEqual(NESTED);
	},
);
