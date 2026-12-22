import { domainOutcomes } from "#rules/stories/domainOutcomes.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/cancelling.spec.ts": `import { Cause, Effect, Exit, Result, Schema } from "effect";
import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const orders = storyKit({});
const Failed = Schema.TaggedStruct("Failure", { orderId: Schema.String });

orders.it("a shipped order stays", [], function* ({ cancel, cause, message, outcome }) {
	const exit = yield* Effect.exit(cancel());
	expect(Exit.isFailure(exit)).toBe(true); // reported: return the outcome in the domain's words
	expect(Cause.hasDies(yield* cause())).toBe(false); // reported
	expect(exit._tag).toBe("Failure"); // reported
	const again = yield* cancel().pipe(Effect.asVoid, Effect.result);
	yield* Effect.sync(() => {
		expect(again._tag).toBe("Failure"); // reported
	});
	expect(Result.isFailure(again)).toBe(true); // reported
	const third = yield* cancel().pipe(Effect.exit);
	expect(third._tag).toBe("Failure"); // reported
	const fourth = yield* Effect.result(cancel());
	expect(fourth._tag).toBe("Failure"); // reported
	expect((yield* Effect.result(cancel()))._tag).toBe("Failure"); // reported
	expect(again).toMatchObject({ _tag: "Failure", failure: { _tag: "OrderShipped" } }); // reported
	expect(again).toMatchObject({ _tag: "Success" }); // reported

	expect(exit.toString()).toContain("shipped");
	expect(yield* outcome()).toBe("already shipped");
	expect(yield* message()).toEqual({ _tag: "Resync" });
	expect(Failed.make({ orderId: "one" })._tag).toBe("Failure");
});

orders.it("an open order goes", [], function* ({ cancel }) {
	const exit = yield* cancel();
	expect(exit._tag).toBe("Cancelled");
});
`,
	"src/test-support/orders.ts": `import { Effect, Exit } from "effect";

export const outcome = Effect.map(Effect.exit(cancel()), (exit) => (Exit.isFailure(exit) ? "already shipped" : "cancelled"));
`,
};

ruleStory.it(
	"a story tells an outcome in the domain's words, not as an Exit, a Cause, a Result or their tag",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(domainOutcomes);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
