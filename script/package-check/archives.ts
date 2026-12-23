import { join } from "node:path";
import { Config, Effect, FileSystem, Schema } from "effect";
import { claudePluginManifest } from "#lib/claudePluginManifest.ts";
import { sha256 } from "#package-check/adapters/sha256.ts";
import { checkPackedArchive, packArchive } from "#package-check/archive.ts";
import { requireThat, writeJson } from "#package-check/io.ts";
import { decodeManifest, type Package } from "#package-check/model.ts";

const Inventory = Schema.Struct({
	packages: Schema.Array(Schema.Struct({ name: Schema.String, sha256: Schema.String })),
	sha: Schema.String,
});
const decodeInventory = Schema.decodeUnknownSync(Schema.fromJsonString(Inventory));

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

const workspaceConcurrency = Effect.gen(function* () {
	const concurrency = yield* Config.Int("CI_WORKSPACE_CONCURRENCY").pipe(Config.withDefault(1));
	yield* requireThat(concurrency > 0, "CI_WORKSPACE_CONCURRENCY must be positive");
	return concurrency;
});

export const prepareArchives = Effect.fn("Packed.prepareArchives")(function* (packages: readonly Package[], archives: string) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.makeDirectory(archives, { recursive: true });
	yield* Effect.forEach(packages, packArchive, { concurrency: yield* workspaceConcurrency, discard: true });
	const inventory = yield* Effect.forEach(packages, (pkg) => Effect.map(fs.readFile(pkg.tarball), (bytes) => ({ bytes, pkg })));
	yield* writeJson(join(archives, "manifest.json"), {
		packages: inventory.map(({ bytes, pkg }) => ({ name: pkg.manifest.name, sha256: sha256(bytes), version: pkg.manifest.version })),
		sha: yield* Config.String("GITHUB_SHA").pipe(Config.withDefault("local")),
	});
});

export const checkArchives = Effect.fn("Packed.checkArchives")(function* (packages: readonly Package[]) {
	const fs = yield* FileSystem.FileSystem;
	const sized = yield* Effect.forEach(packages, (pkg) => Effect.map(fs.stat(pkg.tarball), ({ size }) => ({ pkg, size: Number(size) })));
	const largestFirst = sized.toSorted((left, right) => right.size - left.size);
	yield* Effect.forEach(largestFirst, ({ pkg }) => checkPackedArchive(pkg), { concurrency: yield* workspaceConcurrency, discard: true });
});

export const verifyArchives = Effect.fn("Packed.verifyArchives")(function* (packages: readonly Package[], archives: string) {
	const fs = yield* FileSystem.FileSystem;
	const inventory = decodeInventory(yield* fs.readFileString(join(archives, "manifest.json")));
	const packed = new Map(inventory.packages.map((entry) => [entry.name, entry.sha256]));
	const problems = yield* Effect.forEach(packages, ({ manifest: { name }, tarball }) =>
		packed.has(name)
			? Effect.map(fs.readFile(tarball), (bytes) => (sha256(bytes) === packed.get(name) ? [] : [`${name} changed after it was packed`]))
			: Effect.succeed([`${name} was not packed`]),
	);
	const commit = yield* Config.String("GITHUB_SHA").pipe(Config.withDefault("local"));
	const all = [...(inventory.sha === commit ? [] : [`they were packed for commit ${inventory.sha}, not ${commit}`]), ...problems.flat()];
	yield* requireThat(all.length === 0, `Packed archives do not fit this commit: ${all.join("; ")}`);
});
