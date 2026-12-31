import { Cause } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import { View } from "effect/ui";

type Unshown = AsyncResult.Failure<never, unknown> | AsyncResult.Initial<never, unknown>;

// A component that crashed leaves its place empty unless whoever draws it has a fallback. This makes its crash one of whoever draws it.
export function handCrashOn(drawn: View.Content<never>): View.Content<never> {
	if (drawn._tag !== "Child" || drawn.fallback !== undefined) {
		return drawn;
	}
	return {
		...drawn,
		fallback: (result: Unshown) => {
			if (result._tag === "Failure") {
				throw Cause.squash(result.cause);
			}
			return View.text("");
		},
	};
}
