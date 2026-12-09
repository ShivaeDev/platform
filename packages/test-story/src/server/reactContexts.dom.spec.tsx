import { describe, expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { warningScreen } from "#test/warningScreen.tsx";

// The second story renders what the first one prerendered, because stories and files on a worker share React's modules, so the order is fixed.
describe("a story after one that prerendered a context", { shuffle: false }, () => {
	warningScreen.it("prerenders a screen that provides a context and waits for its data", [], function* ({ prerendersThemedScreen }) {
		expect(yield* prerendersThemedScreen()).toBe("<h1>dark<!-- --> theme</h1><!--$--><p>Loaded on the server</p><!--/$-->");
	});

	warningScreen.it(
		"the next story reads the context's default outside a provider and renders the provider without a two-renderer warning",
		[],
		function* ({ openThemedScreen, openUnthemedScreen, shown, warnings }) {
			yield* openUnthemedScreen();
			expect(yield* shown()).toBe("light theme");

			yield* openThemedScreen();

			yield* outcomes([
				["the screen", () => shown(), "dark themeLoaded in the browser"],
				["the warnings", () => warnings(), { caughtErrors: [], consoleErrors: [] }],
			]);
		},
	);

	warningScreen.it(
		"a server render and a browser render in one story leave no two-renderer warning once the kit marks the server render",
		[],
		function* ({ openThemedScreen, serverRendersThemedScreen, shown, warnings }) {
			yield* serverRendersThemedScreen();

			yield* openThemedScreen();

			yield* outcomes([
				["the screen", () => shown(), "dark themeLoaded in the browser"],
				["the warnings", () => warnings(), { caughtErrors: [], consoleErrors: [] }],
			]);
		},
	);
});
