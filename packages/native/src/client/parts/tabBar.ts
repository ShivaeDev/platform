import { Effect, Queue } from "effect";
import type { PhonePart } from "#client/PhonePart.ts";
import { drawTabs } from "#client/parts/drawTabs.ts";
import { signal } from "#client/parts/signal.ts";

export const tabBar: PhonePart<"tabBar"> = {
	name: "tabBar",
	start: Effect.fnUntraced(function* ({ parts }, { onResume }) {
		if (parts?.tabBar === undefined) {
			return;
		}
		const resumed = yield* signal;
		yield* Effect.acquireRelease(
			Effect.sync(() => onResume(resumed.give)),
			(stop) => Effect.sync(stop),
		);
		yield* drawTabs(parts.tabBar).pipe(
			Effect.catch((cause) => Effect.logWarning("The phone's tab bar did not answer, so the page shows its own until the person comes back", cause)),
			Effect.andThen(Queue.clear(resumed.given)),
			Effect.andThen(Queue.take(resumed.given)),
			Effect.forever,
		);
	}),
};
