import { Effect, FileSystem, Path } from "effect";
import { DEPENDENCY_ENTRIES } from "#test/browserPages.ts";

const builtFiles = Effect.fn("BuildStory.builtFiles")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const assets = path.join(root, "dist", "assets");
	return yield* Effect.forEach(yield* fs.readDirectory(assets), (name) =>
		Effect.map(fs.readFileString(path.join(assets, name)), (text) => ({ name, text })),
	);
});

export const builtScriptWith = Effect.fn("BuildStory.builtScriptWith")(function* (root: string, code: string) {
	const files = yield* builtFiles(root);
	return files
		.filter(({ text }) => text.includes(code))
		.map(({ name }) => name)
		.join(", ");
});

export const bundledDependencyEntries = Effect.fn("BuildStory.bundledDependencyEntries")(function* (root: string) {
	const files = yield* builtFiles(root);
	return DEPENDENCY_ENTRIES.filter((name) => files.some(({ text }) => text.includes(name)));
});
