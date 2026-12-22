import { expect } from "vitest";
import { theme } from "#test-support/theme.ts";

theme.it("every text color and focus ring of the theme is readable in light and dark", [], function* ({ unreadableColors }) {
	expect(yield* unreadableColors()).toStrictEqual([]);
});
