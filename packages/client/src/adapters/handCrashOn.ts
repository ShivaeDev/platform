import { Cause } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import { View } from "effect/ui";
import type { Around } from "#ui/pages.ts";

type Unshown = AsyncResult.Failure<never, unknown> | AsyncResult.Initial<never, unknown>;

// A component that crashed leaves its place empty unless whoever draws it has a fallback. This makes its crash one of whoever draws it.
export function handCrashOn<M>(drawn: View.Content<M, Around>): View.Content<M, Around> {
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
