import type { TestContext } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";

// A body that failed waits for its Scope to close. When that takes too long, Vitest reports its timeout and nothing else.
export function reportHiddenFailure<A, E, R>(body: Effect.Effect<A, E, R>, context: TestContext): Effect.Effect<A, E, R> {
	let failure: Cause.Cause<E> | undefined;
	context.onTestFinished(() => {
		if (context.signal.aborted && failure !== undefined && !Cause.hasInterruptsOnly(failure)) {
			throw Cause.squash(failure);
		}
	});
	return Effect.tapCause(body, (cause) =>
		Effect.sync(() => {
			failure = cause;
		}),
	);
}
