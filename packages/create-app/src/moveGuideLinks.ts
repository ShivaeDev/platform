import { join } from "node:path";
import { Console, Effect, FileSystem } from "effect";
import { docFiles } from "#sourceFiles.ts";

const BEFORE = "github.com/ShivaeDev/platform/blob/main/docs/framework/";
const NOW = "github.com/ShivaeDev/platform/blob/main/packages/platform/docs/";

// Platform's guides moved in 0.119.0. Every older app links to them, and a dead link fails no check.
export const moveGuideLinks = Effect.fn("CreateApp.moveGuideLinks")(function* (target: string) {
	const fs = yield* FileSystem.FileSystem;
	const linking = [...(yield* docFiles(target))].filter(([, text]) => text.includes(BEFORE));
	for (const [file, text] of linking) {
		yield* fs.writeFileString(join(target, file), text.replaceAll(BEFORE, NOW));
	}
	if (linking.length > 0) {
		yield* Console.log(`The links to Platform's guides lead to their new place, in ${linking.map(([file]) => file).join(", ")}.\n`);
	}
});
