import { basename, join } from "node:path";
import { Effect, FileSystem } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { nameAt } from "@shivaedev/quality/imports/packageName.ts";
import { importedModules } from "#package-check/imports.ts";
import type { Package } from "#package-check/model.ts";

// Writes the package's fixtures into the consumer and answers which packages they import.
export const writeFixtures = Effect.fn("Packed.writeFixtures")(function* (
	root: string,
	pkg: Pick<Package, "directory">,
	consumer: string,
	selected?: readonly string[],
) {
	const fs = yield* FileSystem.FileSystem;
	const directory = join(root, "script/package-check/fixtures", pkg.directory.split("/").at(-1) ?? "");
	if (!(yield* fs.exists(directory))) {
		return new Set<string>();
	}
	const fixtures = yield* Effect.forEach(selected ?? (yield* topLevelFiles(directory)), (file) =>
		Effect.map(fs.readFileString(join(directory, file)), (text) => ({ path: basename(file, ".txt"), text })),
	);
	for (const { path, text } of fixtures) {
		yield* fs.writeFileString(join(consumer, path), text);
	}
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(fixtures);
	return new Set(
		[...trees.values()]
			.flatMap(importedModules)
			.filter((name) => !name.startsWith("."))
			.map(nameAt),
	);
});

const topLevelFiles = Effect.fn("Packed.topLevelFiles")(function* (directory: string) {
	const fs = yield* FileSystem.FileSystem;
	const files: string[] = [];
	for (const name of yield* fs.readDirectory(directory)) {
		if ((yield* fs.stat(join(directory, name))).type === "File") {
			files.push(name);
		}
	}
	return files;
});
