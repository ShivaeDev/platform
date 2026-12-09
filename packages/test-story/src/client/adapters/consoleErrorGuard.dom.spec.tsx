import { expect } from "vitest";
import { guardScreen, ScreenFailure } from "#test/guardScreen.tsx";

guardScreen.it(
	"a screen failure declared to the console error guard shows the screen's alert and passes the story",
	[],
	function* ({ alert, expectCaughtError, openScreen }) {
		const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);

		yield* openScreen(new ScreenFailure("Screen unavailable"), { onCaughtError });

		expect(yield* alert()).toBe("Screen unavailable");
	},
);

guardScreen.it.fails(
	"the console error guard fails a story whose screen throws an error it was not told to expect",
	[],
	function* ({ expectCaughtError, openScreen }) {
		const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);
		yield* openScreen(new ScreenFailure("Expected screen failure"), { onCaughtError });

		yield* openScreen(new TypeError("Unexpected screen defect"), { onCaughtError });
	},
);

guardScreen.it.fails(
	"the console error guard fails a story whose expected screen failure renders a React warning",
	[],
	function* ({ expectCaughtError, openScreen }) {
		const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);

		yield* openScreen(new ScreenFailure("Screen unavailable"), { onCaughtError }, true);
	},
);

guardScreen.it.fails(
	"the console error guard fails a story whose expected screen failure never happens",
	[],
	function* ({ expectCaughtError, heading, openScreen }) {
		const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);

		yield* openScreen(null, { onCaughtError });

		expect(yield* heading()).toBe("Screen ready");
	},
);

guardScreen.it("an update outside React's act leaves the story to its screen's own waits", [], function* ({ status, updatesOutsideAct }) {
	yield* updatesOutsideAct();

	expect(yield* status()).toBe("updated");
});

guardScreen.it.fails(
	"the console error guard fails a story that calls React's act outside test-story's act environment",
	[],
	function* ({ updatesInUnmarkedAct }) {
		yield* updatesInUnmarkedAct();
	},
);

guardScreen.it.fails("the console error guard fails a story that leaves console.error replaced", [], function* ({ holdsConsoleError }) {
	yield* holdsConsoleError();
});
