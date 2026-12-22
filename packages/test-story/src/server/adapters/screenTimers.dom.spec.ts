import { expect } from "vitest";
import { timerScreen } from "#test/timerScreen.tsx";

timerScreen.it("typing then settling renders the debounced food search", [], function* ({ enter, settle, results }) {
	expect(yield* results()).toBe("All foods");

	yield* enter("input", "pear");
	yield* settle();

	expect(yield* results()).toBe("Results for pear");
});
