import { expect } from "vitest";
import { scheduledHints } from "#test/scheduledHints.ts";

for (const [count, hint] of [
	[256, "changed notes 1, notes 2"],
	[257, "resync"],
] as const) {
	scheduledHints.it(
		`${count} hints dispatched behind a stalled subscription reach it as ${hint === "resync" ? "one resync" : "one change naming both notes"}`,
		[],
		function* ({ changeEachDispatched, nextHint }) {
			yield* changeEachDispatched(count);

			expect(yield* nextHint()).toBe(hint);
		},
	);
}
