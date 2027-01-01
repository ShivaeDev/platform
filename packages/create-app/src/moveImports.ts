import { join } from "node:path";
import { Console, Effect, FileSystem } from "effect";
import type { Framework } from "#installedFramework.ts";
import { sourceFiles } from "#sourceFiles.ts";
import { withMovedImports } from "#withMovedImports.ts";

export interface GoneImport {
	readonly file: string;
	readonly module: string;
	readonly name: string;
}

// Rewrites the app's imports of what a release moved to another module, and gives back the names that no module has any more, with their files.
export const moveImports = Effect.fn("CreateApp.moveImports")(function* (target: string, before: Framework, after: Framework) {
	const fs = yield* FileSystem.FileSystem;
	const moves = new Map<string, string>();
	const gone: GoneImport[] = [];
	let changed = 0;
	for (const [file, source] of yield* sourceFiles(target)) {
		const result = withMovedImports(source, { after: after.modules, before: before.modules });
		gone.push(...result.gone.map((name) => ({ file, ...name })));
		if (result.source !== source) {
			changed += 1;
			yield* fs.writeFileString(join(target, file), result.source);
		}
		for (const [name, home] of result.moves) {
			moves.set(name, home);
		}
	}
	if (changed > 0) {
		const listed = [...moves].map(([name, home]) => `${name} is in ${home} now`).sort((left, right) => left.localeCompare(right, "en"));
		yield* Console.log(`Moved the imports in ${changed} files:\n${listed.join("\n")}\n`);
	}
	return { changed, gone };
});
