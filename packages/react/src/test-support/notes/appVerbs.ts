import { type Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import type { World } from "#test/notes/story.ts";

export function appVerbs({ browsers, parts: { broken } }: World) {
	return {
		breaksIts: (part: Parameters<typeof broken.add>[0]) => Effect.sync(() => broken.add(part)),
		changesHowNotesLook: () =>
			Effect.sync(() => {
				for (const { kept } of browsers.values()) {
					for (const results of kept.values()) {
						for (const [key, result] of results) {
							results.set(key, { ...result, value: '[{"title":"Buy milk"}]' });
						}
					}
				}
			}),
		isClosedFor: (duration: Duration.Input) => TestClock.adjust(duration),
		isFixed: () => Effect.sync(() => broken.clear()),
	};
}
