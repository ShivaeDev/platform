import { readFile } from "node:fs/promises";
import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { colorContrast, type Theme } from "#theme/colorContrast.ts";
import { unreadableColors } from "#theme/unreadableColors.ts";

export function themeStory(stylesheet: URL) {
	return storyKit({
		create: () => Effect.promise(async () => ({ css: await readFile(stylesheet, "utf8") })),
		name: "theme",
		stages: [],
		verbs: ({ css }) => ({
			contrast: (theme: Theme, foreground: string, background: string) => colorContrast(css, theme, foreground, background),
			unreadableColors: (accents?: readonly string[]) => unreadableColors(css, accents),
		}),
	});
}
