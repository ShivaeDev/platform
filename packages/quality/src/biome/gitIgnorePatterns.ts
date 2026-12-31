import { basename, dirname, relative } from "node:path";
import { posix } from "#inventory/ignoreScope.ts";

function staysReadable(path: string) {
	return basename(path) === "node_modules" || `/${path}/`.includes("/src/generated/");
}

// Biome tries every pattern on every file, and a package can generate thousands of ignored files, so those of one folder become one pattern.
function hidden(folder: string, paths: readonly string[]): readonly string[] {
	const names = paths.length === 1 ? basename(paths[0] ?? "") : `{${paths.map((path) => basename(path)).join(",")}}`;
	const pattern = folder === "." ? names : `${folder}/${names}`;
	return [`!!${pattern}`, `!!${pattern}/**`];
}

// Biome still reads types from a file that `!` ignores, and only `!!` hides it. Types must not depend on whether build output is there, so only installed packages and generated modules stay readable. `!!dist` alone does not match an import of `dist/value.d.ts`.
export function gitIgnorePatterns(root: string, ignored: readonly string[]): readonly string[] {
	const paths = ignored.map((file) => posix(relative(root, file)));
	const folders = Map.groupBy(
		paths.filter((path) => !staysReadable(path)),
		(path) => dirname(path),
	);
	return [...paths.filter(staysReadable).map((path) => `!${path}`), ...[...folders].flatMap(([folder, own]) => hidden(folder, own))];
}
