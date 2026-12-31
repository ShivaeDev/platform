import { Cause } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { View } from "effect/ui";

type Drawn = View.Content<never, AtomRegistry.AtomRegistry>;
type Unshown = AsyncResult.Failure<never, unknown> | AsyncResult.Initial<never, unknown>;

// A component that crashed leaves its place empty unless whoever draws it has a fallback. This makes its crash one of whoever draws it.
export function handCrashOn(drawn: Drawn): Drawn {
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
