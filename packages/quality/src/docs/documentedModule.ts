import { join, posix } from "node:path";
import { Effect, FileSystem, Option } from "effect";
import { exportEntry, exportTargets } from "#imports/packageExports.ts";
import type { WorkspacePackage } from "#imports/workspace.ts";

const BUILT = /^\.\/dist\/(?<path>.+?)(?:\.d)?\.[cm]?[jt]s$/u;

const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts", ".cts"];

function sourcesFor(target: string): readonly string[] {
	const built = BUILT.exec(target)?.groups?.path;
	return built === undefined ? [target] : [target, ...SOURCE_EXTENSIONS.map((extension) => `./src/${built}${extension}`)];
}

function exportedSources(exports: unknown, subpath: string): readonly string[] {
	const entry = exportEntry(typeof exports === "string" || Array.isArray(exports) ? { ".": exports } : exports, subpath);
	if (entry === undefined) {
		return [];
	}
	const [prefix = "", suffix = ""] = entry[0].split("*");
	const star = subpath.slice(prefix.length, subpath.length - suffix.length);
	return exportTargets(entry[1]).flatMap((target) => sourcesFor(target.replace("*", star)));
}

// The file a specifier stands for, or undefined when the package has no such module.
export const documentedModule = Effect.fn("Docs.documentedModule")(function* (
	root: string,
	owner: WorkspacePackage,
	exports: unknown,
	specifier: string,
) {
	const fs = yield* FileSystem.FileSystem;
	const rest = specifier.slice(owner.name.length);
	const subpath = rest === "" ? "." : `.${rest}`;
	const candidates = exports === undefined || exports === null ? [subpath] : exportedSources(exports, subpath);
	const found = yield* Effect.findFirst(
		candidates.map((candidate) => posix.join(owner.directory, candidate)),
		(candidate) => fs.exists(join(root, candidate)),
	);
	return Option.getOrUndefined(found);
});
