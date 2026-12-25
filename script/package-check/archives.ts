import { join } from "node:path";
import { Config, Effect, FileSystem } from "effect";
import { claudePluginManifest } from "#lib/claudePluginManifest.ts";
import { checkPackedArchive, packArchive } from "#package-check/archive.ts";
import { decodeManifest, type Package } from "#package-check/model.ts";

export const workspaceArchives = Effect.fn("Packed.workspaceArchives")(function* (root: string, archives: string) {
	const fs = yield* FileSystem.FileSystem;
	const packages: Package[] = [];
	for (const name of (yield* fs.readDirectory(join(root, "packages"))).sort()) {
		const directory = join(root, "packages", name);
		const path = join(directory, "package.json");
		if (!(yield* fs.exists(path)) || (yield* fs.exists(claudePluginManifest(directory)))) {
			continue;
		}
		const manifest = decodeManifest(yield* fs.readFileString(path));
		packages.push({ directory, manifest, tarball: join(archives, `${name}.tgz`) });
	}
	return packages;
});

const workspaceConcurrency = Config.Int("CI_WORKSPACE_CONCURRENCY").pipe(Config.withDefault(1));

export const prepareArchives = Effect.fn("Packed.prepareArchives")(function* (packages: readonly Package[], archives: string) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.makeDirectory(archives, { recursive: true });
	yield* Effect.forEach(packages, packArchive, { concurrency: yield* workspaceConcurrency, discard: true });
});

export const checkArchives = Effect.fn("Packed.checkArchives")(function* (packages: readonly Package[]) {
	const fs = yield* FileSystem.FileSystem;
	const sized = yield* Effect.forEach(packages, (pkg) => Effect.map(fs.stat(pkg.tarball), ({ size }) => ({ pkg, size: Number(size) })));
	const largestFirst = sized.toSorted((left, right) => right.size - left.size);
	yield* Effect.forEach(largestFirst, ({ pkg }) => checkPackedArchive(pkg), { concurrency: yield* workspaceConcurrency, discard: true });
});
