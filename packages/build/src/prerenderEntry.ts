import { Effect, FileSystem, Option, Path } from "effect";
import { projectFolder } from "#project.ts";

// An application opts in by writing this file, so a build without marketing pages runs no second bundle.
export const prerenderEntry = Effect.fn("Build.prerenderEntry")(function* (viteRoot: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const entry = path.join(yield* projectFolder(viteRoot), "src", "client", "prerender.ts");
	return (yield* fs.exists(entry)) ? Option.some(entry) : Option.none();
});
