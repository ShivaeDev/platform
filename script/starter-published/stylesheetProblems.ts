import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { importEntry } from "#package-check/imports.ts";
import { decodeManifest, targets } from "#package-check/model.ts";
import { type DocumentedImport, importLabel, packageName } from "#starter-published/imports.ts";

// TypeScript has no types for a stylesheet, so the installed package itself answers whether the import works.
export const stylesheetProblems = Effect.fn("Published.stylesheetProblems")(function* (
	consumer: string,
	stylesheets: readonly DocumentedImport[],
	versions: Readonly<Record<string, string>>,
) {
	const fs = yield* FileSystem.FileSystem;
	const problems: string[] = [];
	for (const entry of stylesheets) {
		const name = packageName(entry.specifier);
		const directory = join(consumer, "node_modules", name);
		const manifest = decodeManifest(yield* fs.readFileString(join(directory, "package.json")));
		const files = targets(importEntry(manifest.exports ?? {}, `.${entry.specifier.slice(name.length)}`));
		if (files.length === 0) {
			problems.push(`${importLabel(entry, versions)}: the package exports no such stylesheet`);
		}
		for (const file of files) {
			if (!(yield* fs.exists(join(directory, file)))) {
				problems.push(`${importLabel(entry, versions)}: the package exports ${file} but does not contain it`);
			}
		}
	}
	return problems;
});
