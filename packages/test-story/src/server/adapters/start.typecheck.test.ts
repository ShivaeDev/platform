import { expectTypeOf } from "@effect/vitest";
import { Context, type Effect } from "effect";
import type { Story } from "#server/storyKit.ts";
import { type Bakery, type BurntLoaf, bakery } from "#test/bakery.ts";

class Missing extends Context.Service<Missing, string>()("@shivaedev/test-story/lifecycle/Missing") {}

const needsMissing = bakery.trait("pantry", "a missing service is needed", function* () {
	yield* Missing;
});

bakery.it("retains trait service requirements", [], function* ({ story }) {
	expectTypeOf(story).toExtend<Story<Bakery, Effect.Effect<void, BurntLoaf>>>();
	yield* story.apply([]);
	expectTypeOf(story.apply([needsMissing])).toEqualTypeOf<Effect.Effect<void, unknown, Missing>>();
});

// @ts-expect-error Applying a trait still needs its services from the kit's layer.
bakery.it("refuses a missing mid-story service", [], function* ({ story }) {
	yield* story.apply([needsMissing]);
});
