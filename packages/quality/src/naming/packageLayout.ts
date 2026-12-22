import { posix } from "node:path";
import { Effect } from "effect";
import { type ManifestReadFailure, readPackageManifest } from "#manifestInventory.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import type { RuleInputs } from "#rule.ts";

export interface PackageLayout {
	readonly foldersOf: (path: string) => readonly string[];
	readonly names: ReadonlyMap<string, string>;
	readonly scripts: ReadonlySet<string>;
}

const MANIFEST = "package.json";

const SOURCE_FOLDER = "src";

const RUNNABLE = /\.[cm]?[jt]sx?$/u;

const BUILT = /^dist\/(?<entry>.+)\.[cm]?js$/u;

function texts(value: PackageManifest["bin"] = {}): readonly string[] {
	return typeof value === "string" ? [value] : Object.values(value);
}

function sourcesOf(target: string): readonly string[] {
	const built = BUILT.exec(target)?.groups?.entry;
	return built === undefined ? [target] : [target, `src/${built}.ts`, `src/${built}.tsx`];
}

function packageOf(path: string, roots: readonly string[]): string {
	return roots.find((root) => root === "" || path.startsWith(`${root}/`)) ?? "";
}

function runBy(directory: string, manifest: PackageManifest | undefined): readonly string[] {
	const commands = texts(manifest?.scripts).flatMap((command) => command.split(/\s+/u).filter((token) => RUNNABLE.test(token)));
	const bins = texts(manifest?.bin).flatMap(sourcesOf);
	return [...commands, ...bins].map((target) => posix.join(directory, target));
}

export const packageLayout = Effect.fn("Naming.packageLayout")(function* ({
	files,
	readText,
}: Pick<RuleInputs, "files" | "readText">): Effect.fn.Return<PackageLayout, ManifestReadFailure> {
	const directories = ["", ...files.filter((path) => posix.basename(path) === MANIFEST).map((path) => posix.dirname(path))];
	const manifests = yield* Effect.forEach(
		[...new Set(directories)],
		(directory) =>
			Effect.map(readPackageManifest(readText, directory === "" ? MANIFEST : `${directory}/${MANIFEST}`), (manifest) => ({
				directory: directory === "." ? "" : directory,
				manifest,
			})),
		{ concurrency: "unbounded" },
	);
	const present = manifests.filter((entry) => entry.manifest !== undefined);
	const roots = present.map((entry) => entry.directory).toSorted((left, right) => right.length - left.length);
	const names = new Map(present.flatMap(({ directory, manifest }) => texts(manifest?.name).map((name) => [directory, name] as const)));
	return {
		foldersOf: (path) => {
			const root = packageOf(path, roots);
			const folders = posix.dirname(root === "" ? path : path.slice(root.length + 1)).split("/");
			return folders.filter((folder, index) => folder !== "." && !(index === 0 && folder === SOURCE_FOLDER));
		},
		names,
		scripts: new Set(present.flatMap(({ directory, manifest }) => runBy(directory, manifest))),
	};
});
