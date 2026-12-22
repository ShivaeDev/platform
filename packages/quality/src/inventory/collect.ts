import { join, relative } from "node:path";
import { Effect, FileSystem, PathFilter } from "effect";
import { gitignoreGlobs } from "#config/globs.ts";
import type { SetupFailure } from "#failure.ts";
import { FilesystemFailure, orWhenAbsent, readRequiredText } from "#inventory/filesystem.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { linesOf } from "#inventory/linesOf.ts";
import { skillCopies } from "#inventory/skillCopies.ts";
import { toolOwnedFiles } from "#inventory/toolOwnedFiles.ts";
import { scopeAbove, walk } from "#inventory/walk.ts";
import { manifestsIn } from "#manifests/sorted.ts";
import type { RuleServices, SourceFile } from "#rule.ts";

export interface InventoryScope {
	readonly exclude: readonly string[];
	readonly extensions: readonly string[];
	readonly sources: readonly string[];
}

export interface Inventory {
	readonly files: readonly string[];
	readonly manifestFiles: readonly string[];
	readonly sources: readonly SourceFile[];
}

const READ_CONCURRENCY = 16;

const zoneFiles = Effect.fn("Inventory.zoneFiles")(function* (
	root: string,
	zone: string,
	walked: readonly string[],
): Effect.fn.Return<readonly string[], FilesystemFailure | SetupFailure, RuleServices> {
	const fs = yield* FileSystem.FileSystem;
	const path = join(root, zone);
	if (posix(relative(root, path)).startsWith("..")) {
		return yield* new FilesystemFailure({ message: `source "${zone}" lies outside the repository at ${root}`, path });
	}
	const info = yield* orWhenAbsent<FileSystem.File.Info | undefined>(path, fs.stat(path), undefined);
	if (info === undefined) {
		return yield* new FilesystemFailure({ message: `source "${zone}" does not exist in ${root}`, path });
	}
	if (info.type !== "Directory") {
		return [path];
	}
	return path === root ? walked : yield* walk(path, yield* scopeAbove(root, path));
});

function readSource(root: string, path: string): Effect.Effect<SourceFile, FilesystemFailure, FileSystem.FileSystem> {
	return Effect.map(readRequiredText(join(root, path)), (text) => ({ lines: linesOf(text), path, text }));
}

export const collectInventory = Effect.fn("Inventory.collectInventory")(function* (
	root: string,
	scope: InventoryScope,
): Effect.fn.Return<Inventory, FilesystemFailure | SetupFailure, RuleServices> {
	const excluded = gitignoreGlobs(scope.exclude);
	const paths = yield* walk(root);
	const toolOwned = new Set(yield* toolOwnedFiles(root, paths));
	const copies = yield* skillCopies(paths);
	const zones = yield* Effect.forEach(scope.sources, (zone) => zoneFiles(root, zone, paths), { concurrency: READ_CONCURRENCY });
	const relativePaths = zones.flat().map((absolute) => posix(relative(root, absolute)));
	const files = [...new Set(relativePaths)]
		.filter((path) => !PathFilter.excludes(excluded, path))
		.filter((path) => !toolOwned.has(path))
		.filter((path) => !copies.owns(join(root, path)))
		.sort((left, right) => {
			if (left === right) {
				return 0;
			}
			return left < right ? -1 : 1;
		});
	const sourcePaths = files.filter((path) => scope.extensions.some((extension) => path.endsWith(extension)));
	const sources = yield* Effect.forEach(sourcePaths, (path) => readSource(root, path), { concurrency: READ_CONCURRENCY });
	return { files, manifestFiles: yield* manifestsIn(root, paths), sources };
});
