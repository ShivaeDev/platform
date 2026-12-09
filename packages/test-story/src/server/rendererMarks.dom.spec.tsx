import { outcomes } from "#server/outcomes.ts";
import { warningScreen } from "#test/warningScreen.tsx";

// The second story renders what the first one prerendered, because stories and files on a worker share React's modules.
warningScreen.it("prerenders a screen that provides a context", [], function* ({ prerendersThemedScreen }) {
	yield* outcomes([["the markup", () => prerendersThemedScreen(), "<h1>dark<!-- --> theme</h1>"]]);
});

warningScreen.it(
	"renders the same context provider in the next story without a two-renderer warning",
	[],
	function* ({ openThemedScreen, shown, warnings }) {
		yield* openThemedScreen();

		yield* outcomes([
			["the screen", () => shown(), "dark theme"],
			["the warnings", () => warnings(), { caughtErrors: [], consoleErrors: [] }],
		]);
	},
);
