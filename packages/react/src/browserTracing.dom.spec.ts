import { expect } from "vitest";
import { browserTracesStory } from "#test/browser-traces/story.ts";

for (const event of ["pagehide", "visibilitychange"] as const) {
	browserTracesStory.it(
		`a span that ended before the export interval reaches the host's trace route when the page fires ${event}`,
		[],
		function* ({ endSpan, exported, exports, hide }) {
			yield* endSpan("note saved");
			expect(yield* exports()).toBe(0);

			yield* hide(event);

			expect(yield* exported()).toStrictEqual({ keepalive: [true], spans: ["notes-web: note saved"] });
		},
	);
}
