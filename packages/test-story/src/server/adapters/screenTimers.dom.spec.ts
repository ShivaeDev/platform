import { expect } from "vitest";
import { timerScreen } from "#test/timerScreen.tsx";

timerScreen.it("waiting for a debounced food search moves the clock past its pause", [], function* ({ enter, findText, results }) {
	expect(yield* results()).toBe("All foods");

	yield* enter("input", "pear");
	yield* findText("Results for pear");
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
