import { namedValues } from "#rules/stories/namedValues.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";
import { spec } from "#testing/storySpecFiles.ts";

const ORDERS = spec(`import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
const orders = storyKit({});
const limit = 3;
orders.it("ships", [], function* ({ seed }) {
	expect(result.statusCount).toBe(2); // reported
	expect.soft(total).not["toBe"]((-1)); // reported
	expect(exitCodes).not.toHaveLength((-2)); // reported

	yield* seed({ limit });
	expect(rows).toHaveLength(limit);
	expect(rows).toHaveLength(0);
	expect(total).not.toBe(-0);
	expect(run.exitCode).not.toBe(2);
	expect(exitCode).toBe(1);
	expect(items).toEqual([placed]);
	expect(total).toBe(start + backoff);
});
`);

ruleStory.it(
	"tests/named-values reports a number written into toBe or toHaveLength of a story, and accepts zero, exit codes, named and observed values",
	[repositoryHas(ORDERS, spec("expect(value).toBe(2);", "src/value.test.ts"))],
	function* ({ check, locations }) {
		yield* check(namedValues);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(ORDERS)));
	},
);
