import { Effect, FileSystem, Option, Path, Schema } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import packageInfo from "#package.json" with { type: "json" };
import { COMMAND_LINE, packagesFor } from "#packagesFor.ts";
import { omittedParts } from "#projects/optionalParts.ts";
import type { Platform } from "#projects/platform.ts";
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

export const installedVite = Effect.fn("Native.installedVite")(function* (root: string) {
	const vite = yield* findPackage(root, "vite");
	if (Option.isNone(vite)) {
		return yield* new SyncFailed({ message: "The phone app shows the page Vite builds, and this application has no vite" });
	}
	return vite.value;
});

const peers = new Map(Object.entries(packageInfo.peerDependencies));

function addCommand(flags: readonly string[], names: readonly string[]): readonly string[] {
	return names.length === 0 ? [] : [["pnpm add", ...flags, ...names.map((name) => `${name}@${peers.get(name)}`)].join(" ")];
}

function unlisted(names: readonly string[], found: readonly Installed[]): readonly string[] {
	return names.filter((name) => !found.some((each) => each.name === name));
}

// The packages the projects are made from: Capacitor, the plugin of each declared part, and whatever native plugins the
// application added itself. Capacitor links what the application's own package.json lists, so a package counts only there.
export const readInstalled = Effect.fn("Native.readInstalled")(function* (root: string, app: NativeApp, platforms: readonly Platform[]) {
	const { dependencies, devDependencies } = yield* readManifest(root);
	const listed = Object.keys({ ...dependencies, ...devDependencies });
	const undeclared = omittedParts(app).filter((part) => part.plugins.some((plugin) => listed.includes(plugin)));
	if (undeclared.length > 0) {
		const plugins = undeclared.flatMap((part) => part.plugins);
		const parts = undeclared.map(({ declared }) => declared);
		return yield* new SyncFailed({
			message: `src/nativeApp.ts does not name the parts that ${plugins.join(" and ")} belong to, and Capacitor would link the plugins anyway, so nothing was written. Add ${parts.join(", ")} to its parts, or run: pnpm remove ${plugins.join(" ")}`,
		});
	}
	const found = (yield* Effect.forEach(listed, (name) => findPackage(root, name))).flatMap(Option.toArray);
	const hasCatalog = Object.values({ ...dependencies, ...devDependencies }).some((range) => range.startsWith("catalog:"));
	const saved = hasCatalog ? ["--save-catalog"] : [];
	const commands = [
		...addCommand(saved, unlisted(packagesFor(app, platforms), found)),
		...addCommand(["--save-dev", ...saved], unlisted([COMMAND_LINE], found)),
	];
	const capacitor = found.find(({ name }) => name === COMMAND_LINE);
	if (commands.length > 0 || capacitor === undefined) {
		return yield* new SyncFailed({ message: `The phone app needs packages this application does not have. Run: ${commands.join(" && ")}` });
	}
	const vite = yield* installedVite(root);
	const plugins = found.filter(({ manifest }) => manifest.capacitor !== undefined || manifest.cordova !== undefined);
	return { capacitor, plugins, runtimes: found.filter(({ name }) => name.startsWith("@capacitor/")), vite };
});

export const binOf = Effect.fn("Native.binOf")(function* ({ folder, manifest, name }: Installed, command: string) {
	const path = yield* Path.Path;
	const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.[command];
	if (bin === undefined) {
		return yield* new SyncFailed({ message: `${name} has no ${command} command` });
	}
	return path.join(folder, bin);
});
