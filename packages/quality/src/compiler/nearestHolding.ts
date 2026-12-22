import { join, posix } from "node:path";
import { Effect, FileSystem } from "effect";

function upward(directory: string): readonly string[] {
	return directory === "." ? ["."] : [directory, ...upward(posix.dirname(directory))];
}

// Names the closest folder, from a directory up to the root, that holds the file.
export const nearestHolding = Effect.fn("Compiler.nearestHolding")(function* (root: string, name: string, directories: readonly string[]) {
	const files = yield* FileSystem.FileSystem;
	const folders = [...new Set(directories.flatMap(upward))];
	const holding = new Set(yield* Effect.filter(folders, (folder) => files.exists(join(root, folder, name)), { concurrency: "unbounded" }));
	return (directory: string): string | undefined => upward(directory).find((folder) => holding.has(folder));
});
