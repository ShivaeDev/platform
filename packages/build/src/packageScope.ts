import { Array as Arr, Effect, FileSystem, Path, Schema } from "effect";

const Manifest = Schema.Struct({
	exports: Schema.optionalKey(Schema.Unknown),
	imports: Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)),
	name: Schema.optionalKey(Schema.String),
});

export interface PackageScope {
	readonly directory: string;
	readonly manifest: typeof Manifest.Type;
}

const decodeManifest = Schema.decodeUnknownEffect(Schema.fromJsonString(Manifest));

interface FoundManifest extends PackageScope {
	readonly file: string;
}

// Every package.json above a file, nearest first, up to the first that names its package: that one decides how the file is
// imported, while a nameless one below it only sets its folder's module type.
const manifestsAbove = Effect.fn("Build.manifestsAbove")(function* (file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const found: FoundManifest[] = [];
	for (let directory = path.dirname(file); ; directory = path.dirname(directory)) {
		const manifestPath = path.join(directory, "package.json");
		if (yield* fs.exists(manifestPath)) {
			const manifest = yield* decodeManifest(yield* fs.readFileString(manifestPath));
			found.push({ directory, file: manifestPath, manifest });
			if (manifest.name !== undefined) {
				return found;
			}
		}
		if (path.dirname(directory) === directory) {
			return found;
		}
	}
});

export const packageScopeOf = Effect.fn("Build.packageScopeOf")(function* (file: string) {
	const manifests: readonly PackageScope[] = yield* manifestsAbove(file);
	return Arr.findFirst(manifests, ({ manifest }) => manifest.name !== undefined);
});

export const manifestsOf = Effect.fn("Build.manifestsOf")(function* (files: readonly string[]) {
	const path = yield* Path.Path;
	const onePerFolder = new Map(files.map((file) => [path.dirname(file), file]));
	const manifests = yield* Effect.forEach([...onePerFolder.values()], manifestsAbove, { concurrency: 16 });
	return [...new Set(manifests.flat().map(({ file }) => file))];
});
