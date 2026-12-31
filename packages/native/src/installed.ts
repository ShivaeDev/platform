import { Effect, FileSystem, Option, Path, Schema } from "effect";
import { COMMAND_LINE } from "#packagesFor.ts";
import { SyncFailed } from "#SyncFailed.ts";

const Names = Schema.Record(Schema.String, Schema.String);

const Manifest = Schema.fromJsonString(
	Schema.Struct({
		bin: Schema.optionalKey(Schema.Union([Schema.String, Names])),
		capacitor: Schema.optionalKey(Schema.Unknown),
		cordova: Schema.optionalKey(Schema.Unknown),
		dependencies: Schema.optionalKey(Names),
		devDependencies: Schema.optionalKey(Names),
		version: Schema.optionalKey(Schema.String),
	}),
);

export interface Installed {
	readonly folder: string;
	readonly manifest: typeof Manifest.Type;
	readonly name: string;
	readonly version: string;
}

const readManifest = Effect.fn("Native.readManifest")(function* (folder: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const file = path.join(folder, "package.json");
	return yield* Schema.decodeEffect(Manifest)(yield* fs.readFileString(file)).pipe(
		Effect.mapError((error) => new SyncFailed({ message: `${file} cannot be read: ${error.message}` })),
	);
});

// The package as Node and Capacitor find it from the application: the nearest node_modules that holds it, links followed.
const findPackage = Effect.fn("Native.findPackage")(function* (root: string, name: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (let folder = root; ; folder = path.dirname(folder)) {
		const linked = path.join(folder, "node_modules", name);
		if (yield* fs.exists(path.join(linked, "package.json"))) {
			const real = yield* fs.realPath(linked);
			const manifest = yield* readManifest(real);
			return Option.some<Installed>({ folder: real, manifest, name, version: manifest.version ?? "0.0.0" });
		}
		if (path.dirname(folder) === folder) {
			return Option.none<Installed>();
		}
	}
});

const installed = Effect.fn("Native.installed")(function* (root: string, name: string) {
	const found = yield* findPackage(root, name);
	if (Option.isNone(found)) {
		return yield* new SyncFailed({ message: `The phone app is built with ${name}, and this application does not have it` });
	}
	return found.value;
});

export function installedVite(root: string) {
	return installed(root, "vite");
}

// The packages that the application's own package.json lists and node_modules holds. Capacitor links only those.
export const listedPackages = Effect.fn("Native.listedPackages")(function* (root: string) {
	const { dependencies, devDependencies } = yield* readManifest(root);
	const found = yield* Effect.forEach(Object.keys({ ...dependencies, ...devDependencies }), (name) => findPackage(root, name));
	return found.flatMap(Option.toArray);
});

export const readInstalled = Effect.fn("Native.readInstalled")(function* (root: string) {
	const plugins = (yield* listedPackages(root)).filter(({ manifest }) => manifest.capacitor !== undefined || manifest.cordova !== undefined);
	return { capacitor: yield* installed(root, COMMAND_LINE), plugins, vite: yield* installedVite(root) };
});

export const binOf = Effect.fn("Native.binOf")(function* ({ folder, manifest, name }: Installed, command: string) {
	const path = yield* Path.Path;
	const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.[command];
	if (bin === undefined) {
		return yield* new SyncFailed({ message: `${name} has no ${command} command` });
	}
	return path.join(folder, bin);
});
