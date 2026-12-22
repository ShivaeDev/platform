import { posix } from "node:path";
import { Effect } from "effect";
import { git, readFilesAt } from "#git.ts";
import { historyBase } from "#historyBase.ts";
import type { Workspace } from "#model.ts";
import { decodePackage, isChangeset, packageFolders } from "#workspace.ts";

function isPackageFile(path: string): boolean {
	return (
		["CHANGELOG.md", "package.json"].includes(posix.basename(path)) && packageFolders.some((parent) => posix.dirname(posix.dirname(path)) === parent)
	);
}

function changesetName(path: string): string | undefined {
	const name = path.slice(".changeset/".length);
	return path.startsWith(".changeset/") && isChangeset(name) ? name : undefined;
}

export const readHistory = Effect.fn("Releases.readHistory")(function* (root: string, reference?: string) {
	const base = yield* historyBase(root, reference);
	const paths = (yield* git(root, ["ls-tree", "-r", "--name-only", base])).trim().split("\n");
	const files = yield* readFilesAt(
		root,
		base,
		paths.filter((path) => isPackageFile(path) || changesetName(path) !== undefined),
	);
	const packages = yield* Effect.forEach(
		[...files].filter(([path]) => posix.basename(path) === "package.json"),
		([path, text]) => {
			const directory = posix.dirname(path);
			return decodePackage(directory, text, files.get(`${directory}/CHANGELOG.md`) ?? "# Changelog\n");
		},
	);
	const changesets = [...files].flatMap(([path, text]) => {
		const name = changesetName(path);
		return name === undefined ? [] : [{ name, text }];
	});
	return { changesets, packages } satisfies Workspace;
});
