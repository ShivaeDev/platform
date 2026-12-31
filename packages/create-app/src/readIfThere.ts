import { Effect, FileSystem } from "effect";

export const readIfThere = Effect.fn("CreateApp.readIfThere")(function* (path: string) {
	const fs = yield* FileSystem.FileSystem;
	return (yield* fs.exists(path)) ? yield* fs.readFileString(path) : "";
});
