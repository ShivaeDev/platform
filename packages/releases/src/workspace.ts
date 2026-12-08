import { join } from "node:path";
import { Effect, FileSystem, Order, Path, Schema } from "effect";
import type { ChangesetConfig } from "#config.ts";
import { ReleaseError } from "#error.ts";
import { PackageManifest, type Source, type WorkspacePackage } from "#model.ts";
export const packageFolders = ["packages", "examples"] as const;
const Json = Schema.Record(Schema.String, Schema.Unknown);
export const decodePackage = Effect.fn("Releases.decodePackage")(function* (directory: string, text: string, changelog: string) {
	const json = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Json))(text).pipe(
		Effect.mapError((cause) => new ReleaseError({ cause, message: cause.message })),
	);
	const manifest = yield* Schema.decodeUnknownEffect(PackageManifest)(json).pipe(
		Effect.mapError((cause) => new ReleaseError({ cause, message: cause.message })),
	);
	return { changelog, directory, json, manifest } satisfies WorkspacePackage;
});
export const readOptional = Effect.fn("Releases.readOptional")(function* (path: string, fallback: string) {
	const fs = yield* FileSystem.FileSystem;
	return (yield* fs.exists(path)) ? yield* fs.readFileString(path) : fallback;
});
export const loadConfig = Effect.fn("Releases.loadConfig")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(root, ".changeset/changesets.config.ts");
	if (!(yield* fs.exists(path))) {
		return {} satisfies ChangesetConfig;
	}
	function unloadable(cause: unknown) {
		return new ReleaseError({
			cause,
			message: ".changeset/changesets.config.ts: export default defineConfig({ hooks }); hooks must be typed Effect functions.",
		});
	}
	const paths = yield* Path.Path;
	const url = yield* paths.toFileUrl(path).pipe(Effect.mapError(unloadable));
	const module: {
		default: ChangesetConfig;
	} = yield* Effect.tryPromise({ catch: unloadable, try: () => import(url.href) });
	if (typeof module.default !== "object" || module.default === null) {
		return yield* new ReleaseError({ message: ".changeset/changesets.config.ts: export a config object with defineConfig." });
	}
	if (
		module.default.hooks !== undefined
		&& !(Array.isArray(module.default.hooks) && module.default.hooks.every((hook) => typeof hook === "function"))
	) {
		return yield* new ReleaseError({ message: ".changeset/changesets.config.ts: hooks must be Effect functions, not shell strings." });
	}
	return module.default;
});
const directories = Effect.fn("Releases.directories")(function* (root: string, parent: string) {
	const fs = yield* FileSystem.FileSystem;
	return (yield* fs.exists(join(root, parent))) ? (yield* fs.readDirectory(join(root, parent))).map((name) => `${parent}/${name}`) : [];
});
export const readChangesets = Effect.fn("Releases.readChangesets")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const directory = join(root, ".changeset");
	const names = (yield* fs.exists(directory)) ? yield* fs.readDirectory(directory) : [];
	return yield* Effect.forEach(names.filter(isChangeset).sort(Order.String), (name) =>
		Effect.map(fs.readFileString(join(directory, name)), (text): Source => ({ name, text })),
	);
});
export function isChangeset(name: string): boolean {
	return name !== "README.md" && /^[^/\\]+\.md$/u.test(name);
}
export const readWorkspace = Effect.fn("Releases.readWorkspace")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const paths = [...new Set((yield* Effect.forEach(packageFolders, (parent) => directories(root, parent))).flat())].sort(Order.String);
	const packages: WorkspacePackage[] = [];
	for (const directory of paths) {
		if (!(yield* fs.exists(join(root, directory, "package.json")))) {
			continue;
		}
		const text = yield* fs.readFileString(join(root, directory, "package.json"));
		const changelog = yield* readOptional(join(root, directory, "CHANGELOG.md"), "# Changelog\n");
		packages.push(yield* decodePackage(directory, text, changelog));
	}
	if (new Set(packages.map((pkg) => pkg.manifest.name)).size !== packages.length) {
		return yield* new ReleaseError({ message: "Workspace package names must be unique; fix package.json names." });
	}

	return { changesets: yield* readChangesets(root), packages };
});
