import { Effect, Queue } from "effect";
import type { PhonePart } from "#client/PhonePart.ts";
import { drawTabs } from "#client/parts/drawTabs.ts";
import { resumes } from "#client/parts/resumes.ts";

export const tabBar: PhonePart<"tabBar"> = {
	name: "tabBar",
	start: Effect.fnUntraced(function* ({ parts }, shell) {
		if (parts?.tabBar === undefined) {
			return;
		}
		const resumed = yield* resumes(shell);
		yield* drawTabs(parts.tabBar).pipe(
			Effect.catch((cause) => Effect.logWarning("The phone's tab bar did not answer, so the page shows its own until the person comes back", cause)),
			Effect.andThen(Queue.clear(resumed)),
			Effect.andThen(Queue.take(resumed)),
			Effect.forever,
		);
	}),
};
