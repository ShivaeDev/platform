import { dirname, join } from "node:path";
import { Effect, FileSystem } from "effect";

export const writeAll = Effect.fn("ScriptStory.writeAll")(function* (folder: string, files: Readonly<Record<string, string>>) {
	const fs = yield* FileSystem.FileSystem;
	for (const [path, source] of Object.entries(files)) {
		yield* fs.makeDirectory(dirname(join(folder, path)), { recursive: true });
		yield* fs.writeFileString(join(folder, path), source);
	}
});
