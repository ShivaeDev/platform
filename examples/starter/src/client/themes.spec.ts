import { expect } from "vitest";
import { themeStory } from "@shivaedev/test-kits/theme/adapters/story.ts";

const theme = themeStory(new URL("./main.css", import.meta.url));

theme.it("every text color and focus ring of the theme is readable in light and dark", [], function* ({ unreadableColors }) {
	expect(yield* unreadableColors()).toStrictEqual([]);
});
