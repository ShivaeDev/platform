import { expect } from "vitest";
import { timerScreen } from "#test/timerScreen.tsx";

timerScreen.it("typing then settling renders the debounced food search", [], function* ({ enter, settle, results }) {
	expect(yield* results()).toBe("All foods");

	yield* enter("input", "pear");
	yield* settle();

	expect(yield* results()).toBe("Results for pear");
});

timerScreen.it(
	"a wait that has run out of timers goes on when an answer starts another one",
	[],
	function* ({ startsWaitingFor, suggests, waitedFor }) {
		yield* startsWaitingFor("Results for pear");
		yield* suggests("pear");

		expect(yield* waitedFor("Results for pear")).toBe("succeeded");
	},
);
