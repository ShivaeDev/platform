import type { TestContext } from "@effect/vitest";
import { Context, Data, Effect, Layer } from "effect";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { note, releasedOnClose } from "#test/lifecycleLog.ts";

class BodyFailure extends Data.TaggedError("BodyFailure")<{ readonly message: string }> {}

class Worker extends Context.Service<Worker, { readonly failure: BodyFailure }>()("@shivaedev/test/test/Worker") {}

const { effectApp } = makeEffectIt({
	layer: Layer.effect(
		Worker,
		Effect.gen(function* () {
			yield* note("the shared worker starts");
			yield* releasedOnClose("the shared worker");
			return { failure: new BodyFailure({ message: "the shared worker refused the body" }) };
		}),
	),
});

const refuse = Effect.fnUntraced(function* ({ task }: TestContext) {
	yield* note(`${task.name} ran`);
	return yield* (yield* Worker).failure;
});

effectApp("generator refusal", function* (context) {
	return yield* refuse(context);
});
effectApp("Effect refusal", refuse);
