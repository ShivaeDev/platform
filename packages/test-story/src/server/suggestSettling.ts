import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import { observeScreen } from "#server/observeScreen.ts";
import type { ScreenDriverOptions } from "#server/screenDriver.ts";
import { MissingTarget } from "#server/screenMisses.ts";

// A step does not wait, so the most common reason for a missing target is a page that has not finished.
export function suggestSettling(options: Pick<ScreenDriverOptions, "activity" | "pending" | "transport">) {
	return Effect.fnUntraced(function* (error: unknown) {
		const busy = yield* observeScreen(options, yield* Queue.sliding<void>(1));
		if (error instanceof MissingTarget && (yield* busy).length > 0) {
			error.message += "\nhelp: The page is still busy. `yield* settle()` before this step.";
		}
	}, Effect.scoped);
}
