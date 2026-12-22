import { groupedOutcomes } from "#rules/stories/groupedOutcomes.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/cancelling.spec.ts": `import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { expect } from "vitest";

const orders = storyKit({});

orders.it("a cancelled order is refunded", [], function* ({ cancel, order, orderPlaced, refunds, stock }) {
	yield* orderPlaced();
	expect(yield* order()).toBe("open");
	yield* cancel();
	expect(yield* order()).toBe("cancelled"); // reported: yield* outcomes([["label", () => readout(), expected], …])
	expect((yield* stock()).reserved).not.toContain("order 1");
	expect(yield* refunds()).toEqual(["order 1"]);
	yield* cancel();
	yield* outcomes([
		["order", () => order(), "cancelled"],
		["refunds", () => refunds(), ["order 1"]],
	]);
	const refunded = yield* refunds();
	expect(refunded).toEqual(["order 1"]);
	expect(refunded).not.toContain("order 2");
});
`,
	"src/refunds.test.ts": `import { it } from "@effect/vitest";
import { expect } from "vitest";
import { order, refunds } from "#orders.ts";

it.effect("is no story", function* () {
	expect(yield* order()).toBe("open");
	expect(yield* refunds()).toEqual([]);
});
`,
};

ruleStory.it(
	"several outcomes after one action are rows of one outcomes call, so the story's words lead each line",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(groupedOutcomes);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
