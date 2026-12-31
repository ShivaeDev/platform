import { brotliDecompressSync } from "node:zlib";
import { Effect, FileSystem, Path, Schema } from "effect";
import { DEPENDENCY_ENTRIES } from "#test/browserPages.ts";

const builtFiles = Effect.fn("BuildStory.builtFiles")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const assets = path.join(root, "dist", "assets");
	const names = yield* fs.readDirectory(assets);
	return yield* Effect.forEach(
		names.filter((name) => !/\.(?:br|map)$/u.test(name)),
		(name) => Effect.map(fs.readFileString(path.join(assets, name)), (text) => ({ name, text })),
	);
});

// Whether each built file has a brotli copy beside it that unpacks to the same file.
export const brotliCopies = Effect.fn("BuildStory.brotliCopies")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const copies = yield* Effect.forEach(yield* builtFiles(root), ({ name, text }) =>
		fs.readFile(path.join(root, "dist", "assets", `${name}.br`)).pipe(
			Effect.map((packed) => (brotliDecompressSync(packed).toString() === text ? "the same file" : "another file")),
			Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed("none")),
		),
	);
	return [...new Set(copies)];
});

const ScriptMap = Schema.fromJsonString(Schema.Struct({ sources: Schema.Array(Schema.String), sourcesContent: Schema.optional(Schema.Unknown) }));

// The source files that the maps beside the built scripts lead to, and whether a map carries their text.
export const mappedSources = Effect.fn("BuildStory.mappedSources")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const assets = path.join(root, "dist", "assets");
	const names = (yield* fs.readDirectory(assets)).filter((name) => name.endsWith(".map"));
	const maps = yield* Effect.forEach(names, (name) => Effect.flatMap(fs.readFileString(path.join(assets, name)), Schema.decodeEffect(ScriptMap)));
	return {
		sources: maps.flatMap(({ sources }) => sources.map((source) => path.relative(root, path.resolve(assets, source)))),
		text: maps.some(({ sourcesContent }) => sourcesContent !== undefined) ? "included" : "left out",
	};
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
