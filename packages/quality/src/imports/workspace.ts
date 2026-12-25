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

// Joining also makes `./packages/*` and `packages/*/` the same as `packages/*`; matchesGlob compares patterns as written.
function manifestPattern(pattern: string): string {
	return posix.join(pattern, MANIFEST);
}

const memberOf = Effect.fn("Imports.memberOf")(function* (inputs: Reader) {
	const pnpm = yield* inputs.readText(PNPM_WORKSPACE);
	const patterns = [
		...(pnpm === undefined ? [] : yield* Effect.fromResult(pnpmWorkspaceList(pnpm, "packages"))),
		...npmPatterns(yield* readPackageManifest(inputs.readText, MANIFEST)),
	];
	const included = patterns.filter((pattern) => !pattern.startsWith(NEGATION)).map(manifestPattern);
	const excluded = patterns.filter((pattern) => pattern.startsWith(NEGATION)).map((pattern) => manifestPattern(pattern.slice(NEGATION.length)));
	return (manifest: string) => {
		function matches(pattern: string): boolean {
			return posix.matchesGlob(manifest, pattern);
		}
		return included.some(matches) && !excluded.some(matches);
	};
});

export const workspacePackages = Effect.fn("Imports.workspacePackages")(function* (inputs: Reader) {
	const member = yield* memberOf(inputs);
	const manifests = manifestFiles(inputs);
	const directories = manifests
		.filter((file) => posix.basename(file) === MANIFEST && file !== MANIFEST)
		.filter(member)
		.map((manifest) => posix.dirname(manifest));
	const named = yield* Effect.forEach(
		directories,
		(directory) =>
			Effect.map(readPackageManifest(inputs.readText, posix.join(directory, MANIFEST)), (manifest) => ({ directory, name: manifest?.name })),
		{ concurrency: "unbounded" },
	);
	return named.flatMap(({ directory, name }): readonly WorkspacePackage[] => (name === undefined ? [] : [{ directory, name }]));
});

const owners = new WeakMap<readonly WorkspacePackage[], ReadonlyMap<string, WorkspacePackage>>();

function ownersOf(packages: readonly WorkspacePackage[]): ReadonlyMap<string, WorkspacePackage> {
	const known = owners.get(packages) ?? new Map(packages.map((owner) => [owner.directory, owner]));
	owners.set(packages, known);
	return known;
}

// Rules ask this for every file and import, so it looks up the folders above the path instead of comparing every package.
export function packageOf(packages: readonly WorkspacePackage[], path: string): WorkspacePackage | undefined {
	const known = ownersOf(packages);
	for (let end = path.lastIndexOf("/"); end !== -1; end = path.lastIndexOf("/", end - 1)) {
		const owner = known.get(path.slice(0, end));
		if (owner !== undefined) {
			return owner;
		}
	}
	return undefined;
}
