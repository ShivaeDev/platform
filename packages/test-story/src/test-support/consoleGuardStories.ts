import { guardScreen, ScreenFailure } from "#test/guardScreen.tsx";

guardScreen.it("an error it was not told to expect", [], function* ({ expectCaughtError, openScreen }) {
	const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);
	yield* openScreen(new ScreenFailure("Expected screen failure"), { onCaughtError });

	yield* openScreen(new TypeError("Unexpected screen defect"), { onCaughtError });
});

guardScreen.it("a React warning", [], function* ({ expectCaughtError, openScreen }) {
	const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);

	yield* openScreen(new ScreenFailure("Screen unavailable"), { onCaughtError }, true);
});

guardScreen.it("an expected failure that never happens", [], function* ({ expectCaughtError, openScreen }) {
	const onCaughtError = yield* expectCaughtError((error) => error instanceof ScreenFailure);

	yield* openScreen(null, { onCaughtError });
});

guardScreen.it("console.error left replaced", [], function* ({ holdsConsoleError }) {
	yield* holdsConsoleError();
});
