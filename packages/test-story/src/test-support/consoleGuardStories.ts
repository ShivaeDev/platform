import { guardScreen } from "#test/guardScreen.ts";

guardScreen.it("an error that the page logs", [], function* ({ logsError }) {
	yield* logsError();
});

guardScreen.it("console.error left replaced", [], function* ({ holdsConsoleError }) {
	yield* holdsConsoleError();
});
