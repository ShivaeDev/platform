import { expect } from "vitest";
import { screenConnections } from "#test/screenConnections.ts";

screenConnections.it(
	"after another viewer's write, the screen's sync shows the change on the connected app's screen",
	[],
	function* ({ connects, otherViewerWrites, shown, sync }) {
		yield* connects("alice");
		expect(yield* shown()).toBe("First");

		yield* otherViewerWrites("Second");
		yield* sync();

		expect(yield* shown()).toBe("Second");
	},
);

screenConnections.it("a sync before the app connects completes at once and leaves the screen empty", [], function* ({ shown, sync }) {
	yield* sync();

	expect(yield* shown()).toBe("");
});
