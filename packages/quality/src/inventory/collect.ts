import { join, relative, resolve, sep } from "node:path";
import { Effect, FileSystem } from "effect";
import type { SetupFailure } from "#failure.ts";
import { FilesystemFailure, orWhenAbsent, readRequiredText } from "#inventory/filesystem.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { linesOf } from "#inventory/linesOf.ts";
import { type OwnedPaths, ownedPaths } from "#inventory/ownedPaths.ts";
import { SOURCE_EXTENSIONS } from "#inventory/sourceExtensions.ts";
import { walk } from "#inventory/walk.ts";
import { manifestsIn } from "#manifests/sorted.ts";
import type { RuleServices, SourceFile } from "#rule.ts";

export interface Inventory {
	readonly files: readonly string[];
	readonly manifestFiles: readonly string[];
	readonly owned: OwnedPaths;
	readonly sources: readonly SourceFile[];
}

const READ_CONCURRENCY = 16;

const zoneFiles = Effect.fn("Inventory.zoneFiles")(function* (
	root: string,
	zone: string,
	walked: readonly string[],
): Effect.fn.Return<readonly string[], FilesystemFailure | SetupFailure, RuleServices> {
	const fs = yield* FileSystem.FileSystem;
	const path = resolve(join(root, zone));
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
	const inZone = path === resolve(root) ? walked : walked.filter((file) => file.startsWith(`${path}${sep}`));
	// The walk of the repository leaves out what Git ignores, but a config may name such a folder as source.
	return inZone.length === 0 ? yield* walk(path) : inZone;
});

function readSource(root: string, path: string): Effect.Effect<SourceFile, FilesystemFailure, FileSystem.FileSystem> {
	return Effect.map(readRequiredText(join(root, path)), (text) => ({ lines: linesOf(text), path, text }));
}

export const collectInventory = Effect.fn("Inventory.collectInventory")(function* (
	root: string,
	sourceZones: readonly string[],
): Effect.fn.Return<Inventory, FilesystemFailure | SetupFailure, RuleServices> {
	const paths = yield* walk(root);
	const owned = yield* ownedPaths(root, paths);
	const tools = new Set(owned.tools);
	const zones = yield* Effect.forEach(sourceZones, (zone) => zoneFiles(root, zone, paths), { concurrency: READ_CONCURRENCY });
	const relativePaths = zones.flat().map((absolute) => posix(relative(root, absolute)));
	const files = [...new Set(relativePaths)]
		.filter((path) => !tools.has(path))
		.filter((path) => !owned.copies.some((copy) => path === copy || path.startsWith(`${copy}/`)))
		.sort((left, right) => {
			if (left === right) {
				return 0;
			}
			return left < right ? -1 : 1;
		});
	const sourcePaths = files.filter((path) => SOURCE_EXTENSIONS.some((extension) => path.endsWith(extension)));
	const sources = yield* Effect.forEach(sourcePaths, (path) => readSource(root, path), { concurrency: READ_CONCURRENCY });
	return { files, manifestFiles: yield* manifestsIn(root, paths), owned, sources };
});
