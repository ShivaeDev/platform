import { dirname, join } from "node:path";
import { Effect, FileSystem } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { nameAt } from "@shivaedev/quality/imports/packageName.ts";
import { importedModules } from "#package-check/imports.ts";
import type { Package } from "#package-check/model.ts";

const SUFFIX = ".txt";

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
	const files = selected ?? (yield* fs.readDirectory(directory, { recursive: true })).filter((file) => file.endsWith(SUFFIX));
	const fixtures = yield* Effect.forEach(files, (file) =>
		Effect.map(fs.readFileString(join(directory, file)), (text) => ({ path: file.slice(0, -SUFFIX.length), text })),
	);
	for (const { path, text } of fixtures) {
		yield* fs.makeDirectory(dirname(join(consumer, path)), { recursive: true });
		yield* fs.writeFileString(join(consumer, path), text);
	}
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(fixtures.filter(({ path }) => path.endsWith(".ts")));
	return new Set(
		[...trees.values()]
			.flatMap(importedModules)
			.filter((name) => !name.startsWith("."))
			.map(nameAt),
	);
});
