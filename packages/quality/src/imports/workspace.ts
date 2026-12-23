import { posix } from "node:path";
import { Effect } from "effect";
import { pnpmWorkspaceList } from "#imports/pnpmWorkspaceList.ts";
import { manifestFiles, readPackageManifest } from "#manifestInventory.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import type { RuleInputs } from "#rule.ts";

export interface WorkspacePackage {
	readonly directory: string;
	readonly name: string;
}

type Reader = Pick<RuleInputs, "files" | "readText"> & Partial<Pick<RuleInputs, "root">>;

const MANIFEST = "package.json";

const PNPM_WORKSPACE = "pnpm-workspace.yaml";

const NEGATION = "!";

function npmPatterns(manifest: PackageManifest | undefined): readonly string[] {
	const workspaces = manifest?.workspaces ?? [];
	return "packages" in workspaces ? workspaces.packages : workspaces;
}

// `./packages/*` and `packages/*/` name the same folders as `packages/*`; matchesGlob compares them as written.
function folderPattern(pattern: string): string {
	return posix.join(pattern, ".");
}

const memberOf = Effect.fn("Imports.memberOf")(function* (inputs: Reader) {
	const pnpm = yield* inputs.readText(PNPM_WORKSPACE);
	const patterns = [
		...(pnpm === undefined ? [] : yield* Effect.fromResult(pnpmWorkspaceList(pnpm, "packages"))),
		...npmPatterns(yield* readPackageManifest(inputs.readText, MANIFEST)),
	];
	const included = patterns.filter((pattern) => !pattern.startsWith(NEGATION)).map(folderPattern);
	const excluded = patterns.filter((pattern) => pattern.startsWith(NEGATION)).map((pattern) => folderPattern(pattern.slice(NEGATION.length)));
	return (directory: string) =>
		included.some((pattern) => posix.matchesGlob(directory, pattern)) && !excluded.some((pattern) => posix.matchesGlob(directory, pattern));
});

export const workspacePackages = Effect.fn("Imports.workspacePackages")(function* (inputs: Reader) {
	const member = yield* memberOf(inputs);
	const manifests = manifestFiles(inputs);
	const directories = manifests
		.filter((file) => posix.basename(file) === MANIFEST)
		.map((manifest) => posix.dirname(manifest))
		.filter(member);
	const named = yield* Effect.forEach(
		directories,
		(directory) =>
			Effect.map(readPackageManifest(inputs.readText, posix.join(directory, MANIFEST)), (manifest) => ({ directory, name: manifest?.name })),
		{ concurrency: "unbounded" },
	);
	return named.flatMap(({ directory, name }): readonly WorkspacePackage[] => (name === undefined ? [] : [{ directory, name }]));
});

export function packageOf(packages: readonly WorkspacePackage[], path: string): WorkspacePackage | undefined {
	const owners = packages.filter((candidate) => path.startsWith(`${candidate.directory}/`));
	return owners.toSorted((left, right) => right.directory.length - left.directory.length)[0];
}
