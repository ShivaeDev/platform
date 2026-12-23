import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bareScreen } from "#test/bare/screen.tsx";

bareScreen.it("a screen that misses its client or the app's auth stops at its first render and says what to do", [], function* ({ alert }) {
	yield* outcomes([
		["outside the app", () => alert("alone"), expect.stringContaining("Render them under SessionApp or, in a story, by opening the app")],
		["a sign-in page outside the app", () => alert("signIn"), expect.stringContaining("useAuth")],
		[
			"in an app where no module names its contract",
			() => alert("unnamed"),
			expect.stringContaining("must be named by one of the app's client modules"),
		],
	]);
});
