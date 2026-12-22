import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { unreadableColors } from "@shivaedev/test-kits/theme/unreadableColors.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const theme = storyKit({
	create: () => Effect.promise(async () => ({ css: await readFile(fileURLToPath(import.meta.resolve("#client/main.css")), "utf8") })),
	name: "theme",
	stages: [],
	verbs: ({ css }) => ({ unreadableColors: () => Effect.sync(() => unreadableColors(css, ["code-added"])) }),
});
