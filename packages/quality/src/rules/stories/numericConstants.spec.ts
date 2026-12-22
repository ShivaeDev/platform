import { namedValues } from "#rules/stories/namedValues.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";
import { spec } from "#testing/storySpecFiles.ts";

const ORDERS = spec(`import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { SHIPPED } from "./product.ts";
const orders = storyKit({});
const shipped = 2;
const limit = 3;
orders.it("ships", [], function* ({ seed }) {
	expect(count).toBe(shipped); // reported
	const missing = (-1);
	const none = 0;
	expect.soft(total).not["toBe"](missing); // reported
	expect(total).toBe(missing); // reported
	expect(items).toHaveLength(none); // reported
	expect(result.statusCount).toBe(2); // reported
	expect(exitCodes).not.toHaveLength((-2)); // reported

	yield* seed({ limit });
	expect(rows).toHaveLength(limit);
	expect(rows).toHaveLength(0);
	expect(total).not.toBe(-0);
	expect(items).toEqual([placed]);
	expect(items).toHaveLength(orders.length);
	expect(total).toBe(start + backoff);
	expect(count).toBe(SHIPPED);
});
`);

ruleStory.it(
	"tests/named-values reports a numeric constant that only matchers read like a bare number, and accepts zero, observed values and a constant that the story also passes to its kit",
	[
		repositoryHas(
			ORDERS,
			{ content: "export const SHIPPED = 2;", path: "src/product.ts" },
			spec("const sum = 2; expect(value).toBe(sum);", "src/value.test.ts"),
		),
	],
	function* ({ check, locations }) {
		yield* check(namedValues);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(ORDERS)));
	},
);
