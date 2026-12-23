import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bareScreen } from "#test/bare/screen.tsx";

bareScreen.it("a screen whose client is missing stops at its first render and says what to do", [], function* ({ alert }) {
	yield* outcomes([
		["outside the app", () => alert("alone"), expect.stringContaining("Render them under SessionApp, in a story by opening the app")],
		[
			"in an app where no module names its contract",
			() => alert("unnamed"),
			expect.stringContaining("must be named by one of the app's client modules"),
		],
	]);
});
