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

for (const event of ["online", "visibilitychange"] as const) {
	screenConnections.it(
		`after the page hears ${event}, the screen settles with a write it had no news of`,
		[],
		function* ({ comesBack, connects, otherViewerWritesUnannounced, shown }) {
			yield* connects("alice");
			otherViewerWritesUnannounced("Second");
			expect(yield* shown()).toBe("First");

			yield* comesBack(event);

			expect(yield* shown()).toBe("Second");
		},
	);
}
