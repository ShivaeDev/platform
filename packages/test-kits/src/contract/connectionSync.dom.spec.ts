import { expect } from "vitest";
import { screenConnections } from "#test/screenConnections.ts";

screenConnections.it(
	"after a second session connects, the screen's sync shows another viewer's write on the second session's screen",
	[],
	function* ({ connects, otherViewerWrites, shown, sync }) {
		yield* connects("alice");
		yield* connects("bob");
		expect(yield* shown()).toBe("First");

		yield* otherViewerWrites("Second");
		yield* sync();

		expect(yield* shown()).toBe("Second");
	},
);

screenConnections.it(
	"when the person comes back to the page, the screen settles with a write it had no news of",
	[],
	function* ({ comesBack, connects, otherViewerWritesUnannounced, shown }) {
		yield* connects("alice");
		otherViewerWritesUnannounced("Second");
		expect(yield* shown()).toBe("First");

		yield* comesBack();

		expect(yield* shown()).toBe("Second");
	},
);
