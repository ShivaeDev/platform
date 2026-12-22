import { type Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import type { World } from "#test/notes/story.ts";

export function appVerbs({ parts: { broken } }: World) {
	return {
		breaksIts: (part: Parameters<typeof broken.add>[0]) => Effect.sync(() => broken.add(part)),
		isClosedFor: (duration: Duration.Input) => TestClock.adjust(duration),
		isFixed: () => Effect.sync(() => broken.clear()),
	};
}
