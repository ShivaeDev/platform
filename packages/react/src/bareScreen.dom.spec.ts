import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bareScreen } from "#test/bare/screen.tsx";

bareScreen.it("a screen that asks for its client outside the app says where to render it", [], function* ({ alert }) {
	yield* outcomes([["what it says", alert, expect.stringContaining("Render them under SessionApp, in a story by opening the app")]]);
});
