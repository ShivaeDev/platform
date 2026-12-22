import { domainOutcomes } from "#rules/stories/domainOutcomes.ts";
import { groupedOutcomes } from "#rules/stories/groupedOutcomes.ts";
import { namedValues } from "#rules/stories/namedValues.ts";
import { specHelpers } from "#rules/stories/specHelpers.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";
import { inStory } from "#testing/storySpecFiles.ts";

const STORY = [
	'import { Effect, Exit } from "effect"; function place() {}',
	inStory(
		'expect(count).toBe(2); yield* Effect.sleep("50 millis");',
		"expect(Exit.isFailure(yield* order())).toBe(true);",
		'expect(yield* refunds()).toEqual(["order 1"]);',
	),
].join("\n");

const RULES = [
	{ line: 3, rule: namedValues },
	{ line: 1, rule: specHelpers },
	{ line: 4, rule: domainOutcomes },
	{ line: 4, rule: groupedOutcomes },
];

for (const { line, rule } of RULES) {
	for (const path of ["src/orders.test.ts", "src/orders.spec.ts", "src/orders.slow.test.ts", "src/pane.dom.test.ts"]) {
		ruleStory.it(
			`${rule.id} holds ${path}, a test named after its module, to the story rules`,
			[repositoryHas({ content: STORY, path })],
			function* ({ check, locations }) {
				yield* check(rule);

				yield* assertThat(yield* locations(), (actual) => actual.toEqual([`${path}:${line}`]));
			},
		);
	}
}

for (const { rule } of RULES) {
	ruleStory.it(
		`${rule.id} leaves plain Vitest declarations in a spec to tests/story-specs`,
		[
			repositoryHas({
				content: [
					'import { it } from "vitest";',
					'import { Effect } from "effect"; function place() {}',
					'it("plain", function* () { expect(count).toBe(2); yield* Effect.sleep("1 second"); expect(answer._tag).toBe("Failure"); expect(yield* order()).toBe("cancelled"); expect(yield* refunds()).toEqual([]); });',
				].join("\n"),
				path: "src/orders.spec.ts",
			}),
		],
		function* ({ check }) {
			yield* assertThat(yield* check(rule), (actual) => actual.toEqual([]));
		},
	);
}
