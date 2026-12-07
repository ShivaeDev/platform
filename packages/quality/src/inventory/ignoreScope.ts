import { dirname, relative, resolve } from "node:path";
import { IgnoreFile, PathFilter } from "effect";

export interface IgnoreScope {
	readonly filter: PathFilter.PathFilter;
	readonly ignored?: ReadonlySet<string>;
	// The directory of the first ignore file; every later one lies below it.
	readonly root: string | undefined;
}

export const emptyScope: IgnoreScope = { filter: PathFilter.empty, root: undefined };

export function posix(path: string): string {
	return path.replaceAll("\\", "/");
}

export function withIgnoreFile(scope: IgnoreScope, base: string, contents: string): IgnoreScope {
	const root = scope.root ?? base;
	const directory = posix(relative(root, base));
	return {
		filter: PathFilter.concat(scope.filter, IgnoreFile.gitignore(contents, { scope: directory === "" ? undefined : directory })),
		root,
	};
}

export function isIgnored(scope: IgnoreScope, path: string, directory: boolean): boolean {
	if (scope.ignored !== undefined) {
		for (let ancestor = resolve(path); ; ancestor = dirname(ancestor)) {
			if (scope.ignored.has(ancestor)) {
				return true;
			}
			if (ancestor === dirname(ancestor)) {
				return false;
			}
		}
	}
	if (scope.root === undefined) {
		return false;
	}
	const rel = posix(relative(scope.root, path));
	return rel !== "" && !rel.startsWith("..") && PathFilter.excludes(scope.filter, rel, { directory });
}
