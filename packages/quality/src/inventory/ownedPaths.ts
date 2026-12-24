import { Effect, Path } from "effect";
import { posix } from "#inventory/ignoreScope.ts";
import { skillCopies } from "#inventory/skillCopies.ts";
import { toolOwnedFiles } from "#inventory/toolOwnedFiles.ts";

export interface OwnedPaths {
	readonly copies: readonly string[];
	readonly tools: readonly string[];
}

export function withoutOwned({ copies, tools }: OwnedPaths, files: readonly string[]): readonly string[] {
	const byTools = new Set(tools);
	return files.filter((path) => !(byTools.has(path) || copies.some((copy) => path === copy || path.startsWith(`${copy}/`))));
}

// What the tools and the skills command write into the repository, from the paths one walk of it found.
export const ownedPaths = Effect.fn("Inventory.ownedPaths")(function* (root: string, paths: readonly string[]) {
	const { relative } = yield* Path.Path;

	const copies = yield* skillCopies(paths);
	return { copies: copies.paths.map((path) => posix(relative(root, path))), tools: yield* toolOwnedFiles(root, paths) } satisfies OwnedPaths;
});
