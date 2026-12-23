import { join, posix, sep } from "node:path";
import { Effect, FileSystem, Schema } from "effect";
import { dependencyKeys } from "#lib/dependencyKeys.ts";
import { exportTargets } from "#package-check/exports.ts";
import { generatedProblems } from "#package-check/generatedProblems.ts";
import { CODE, missingImportTargets } from "#package-check/imports.ts";
import { command, requireThat } from "#package-check/io.ts";
import { bins, decodeManifest, type Manifest, type Package, targets } from "#package-check/model.ts";

const exact = /^(?:npm:.+@)?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u;
const SourceMap = Schema.fromJsonString(Schema.Struct({ sourceRoot: Schema.optional(Schema.String), sources: Schema.Array(Schema.String) }));
const decodeMap = Schema.decodeUnknownSync(SourceMap);
const READ_CONCURRENCY = 32;
const TEST_FILE = /(?:^|\/)(?:tests?|test-support)\/|\.(?:test|spec)\.[^/]*$/u;

type Packed = ReadonlySet<string>;

function dependencyProblems(manifest: Manifest): string[] {
	const inexact = dependencyKeys.flatMap((key) =>
		Object.entries(manifest[key] ?? {}).flatMap(([name, version]) => (exact.test(version) ? [] : [`${key}.${name} is not exact: ${version}`])),
	);
	const nodeVersion = manifest.peerDependencies?.["@effect/platform-node"] ?? manifest.dependencies?.["@effect/platform-node"];
	const lacksSharedPeer =
		Object.keys(bins(manifest)).length > 0
		&& nodeVersion !== undefined
		&& manifest.peerDependencies?.["@effect/platform-node-shared"] !== nodeVersion;
	return lacksSharedPeer ? [...inexact, `executable needs @effect/platform-node-shared as an exact peer at ${nodeVersion}`] : inexact;
}

function filesProblem(pattern: string, packed: Packed): string[] {
	if (pattern.startsWith("!")) {
		const excluded = [pattern.slice(1), `${pattern.slice(1)}/**`];
		return [...packed].some((path) => excluded.some((glob) => posix.matchesGlob(path, glob))) ? [`packs files that ${pattern} excludes`] : [];
	}
	return [...packed].some((path) => path === pattern || path.startsWith(`${pattern}/`)) ? [] : [`empty files entry ${pattern}`];
}

function contentProblems(manifest: Manifest, packed: Packed): string[] {
	const required = [...exportTargets(manifest, packed), ...targets(manifest.types), ...Object.values(bins(manifest))];
	return [
		...required.filter((target) => !packed.has(posix.normalize(target))).map((target) => `missing manifest target ${target}`),
		...(manifest.files ?? [])
			.filter((pattern) => manifest.version !== "0.0.0" || pattern !== "CHANGELOG.md")
			.flatMap((pattern) => filesProblem(pattern, packed)),
		...[...packed].filter((path) => TEST_FILE.test(path)).map((path) => `packed test file ${path}`),
	];
}

const readAll = Effect.fn("Packed.readAll")(function* (folder: string, paths: readonly string[]) {
	const fs = yield* FileSystem.FileSystem;
	return yield* Effect.forEach(paths, (path) => Effect.map(fs.readFileString(join(folder, path)), (text) => [path, text] as const), {
		concurrency: READ_CONCURRENCY,
	});
});

const mapProblems = Effect.fn("Packed.mapProblems")(function* (folder: string, packed: Packed) {
	const maps = yield* readAll(
		folder,
		[...packed].filter((path) => path.endsWith(".map")),
	);
	return maps.flatMap(([path, text]) => {
		const { sourceRoot = "", sources } = decodeMap(text);
		return sources
			.map((source) => posix.join(posix.dirname(path), sourceRoot, source))
			.filter((source) => !packed.has(source))
			.map((source) => `${path} references missing ${source}`);
	});
});

const packedFiles = Effect.fn("Packed.packedFiles")(function* (folder: string) {
	const fs = yield* FileSystem.FileSystem;
	const entries = (yield* fs.readDirectory(folder, { recursive: true })).map((entry) => entry.split(sep).join(posix.sep)).sort();
	return new Set(
		yield* Effect.filter(entries, (entry) => Effect.map(fs.stat(join(folder, entry)), ({ type }) => type === "File"), {
			concurrency: READ_CONCURRENCY,
		}),
	);
});

export const packArchive = Effect.fn("Packed.packArchive")(function* (pkg: Package) {
	yield* command(pkg.directory, "pnpm", ["pack", "--out", pkg.tarball]);
});

export const checkPackedArchive = Effect.fn("Packed.checkPackedArchive")(function* (pkg: Package) {
	const fs = yield* FileSystem.FileSystem;
	const unpacked = yield* fs.makeTempDirectoryScoped({ prefix: "platform-packed-" });
	yield* command(unpacked, "tar", ["-xzf", pkg.tarball]);
	const folder = join(unpacked, "package");
	const packed = yield* packedFiles(folder);
	const manifest = decodeManifest(yield* fs.readFileString(join(folder, "package.json")));
	const code = yield* readAll(
		folder,
		[...packed].filter((path) => CODE.test(path)),
	);
	const problems = [
		...dependencyProblems(manifest),
		...(yield* missingImportTargets(manifest.imports ?? {}, packed, new Map(code))),
		...contentProblems(manifest, packed),
		...(yield* mapProblems(folder, packed)),
		...(yield* generatedProblems(pkg, folder, new Map(code))),
	];
	yield* requireThat(problems.length === 0, problems.map((problem) => `${manifest.name}: ${problem}`).join("\n"));
	return manifest;
}, Effect.scoped);
