import { groupedOutcomes } from "#rules/stories/groupedOutcomes.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/cancelling.spec.ts": `import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Effect } from "effect";

const orders = storyKit({});

for (const [paid, says] of [
	[true, "refunded"],
	[false, "cancelled"],
] as const) {
	orders.it(\`a cancelled order, paid: \${paid}, is \${says}\`, [], function* ({ cancel, mails, notice, order }) {
		const answer = yield* cancel({ paid });
		yield* outcomes([
			["answer", () => Effect.succeed(answer), says], // reported: ["label", report, expected]
			["notice", () => Effect.sync(notice), says], // reported: ["label", notice, expected]
			["mails", () => Effect.sync(() => mails().length), 1], // reported: Put the function itself in the row
			["order", () => order(), paid ? "refunded" : "cancelled"], // reported: Write each expected value beside its input
			["answer again", answer, says],
			["notice again", notice, says],
			["mails again", () => mails().length, 1],
		]);
	});
}
`,
	"src/prices.unit.test.ts": `import { expect, it } from "vitest";
import { price } from "#prices.ts";

it.each([
	["a member", 90, "member"],
	["a guest", 100, "guest"],
] as const)("%s pays %i", (_buyer, pays, kind) => {
	expect(price(kind)).toBe(kind === "member" ? 90 : 100); // reported
	expect(price(kind)).toBe(pays);
	expect(kind === "member" ? price(kind) : 100).toBe(pays);
	expect({ kind, pays }).toMatchObject({ pays: price(kind) });
});
`,
};

ruleStory.it(
	"a row holds the value or the function that reads it, and each case has its expected value written out",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(groupedOutcomes);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
