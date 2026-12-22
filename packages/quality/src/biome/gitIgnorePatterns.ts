import { basename, relative } from "node:path";
import { inGeneratedFolder } from "#imports/generatedFolders.ts";
import { posix } from "#inventory/ignoreScope.ts";

// Biome still reads types from a file that `!` ignores, and only `!!` hides it. Types must not depend on whether build output is there, so only installed packages and generated modules stay readable. `!!dist` alone does not match an import of `dist/value.d.ts`.
function patternsOf(path: string): readonly string[] {
	return basename(path) === "node_modules" || inGeneratedFolder(path) ? [`!${path}`] : [`!!${path}`, `!!${path}/**`];
}

export function gitIgnorePatterns(root: string, ignored: readonly string[]): readonly string[] {
	return ignored.map((file) => posix(relative(root, file))).flatMap(patternsOf);
}
