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

guardScreen.it(
	"an update outside React's act leaves the story to its screen's own waits",
	[],
	function* ({ statusAfterTheUpdate, updatesOutsideAct }) {
		yield* updatesOutsideAct();

		expect(yield* statusAfterTheUpdate()).toBe("updated");
	},
);
