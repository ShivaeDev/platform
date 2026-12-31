import { Effect, Path } from "effect";

// The folder itself and every folder that holds it, nearest first.
export const foldersFrom = Effect.fn("Build.foldersFrom")(function* (folder: string) {
	const path = yield* Path.Path;
	const folders = [folder];
	for (let above = path.dirname(folder); above !== folders.at(-1); above = path.dirname(above)) {
		folders.push(above);
	}
	return folders;
});
