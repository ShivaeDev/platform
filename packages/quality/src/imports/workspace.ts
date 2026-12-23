import { posix } from "node:path";
import { Effect } from "effect";
import { pnpmWorkspacePatterns } from "#imports/pnpmWorkspacePatterns.ts";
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

const LEADING_DOT = /^\.\//u;

const TRAILING_SLASHES = /\/+$/u;

function npmPatterns(manifest: PackageManifest | undefined): readonly string[] {
	const workspaces = manifest?.workspaces ?? [];
	return "packages" in workspaces ? workspaces.packages : workspaces;
}

function manifestPattern(pattern: string): string {
	return posix.join(pattern.replace(LEADING_DOT, "").replace(TRAILING_SLASHES, ""), MANIFEST);
}

const memberOf = Effect.fn("Imports.memberOf")(function* (inputs: Reader) {
	const pnpm = yield* inputs.readText(PNPM_WORKSPACE);
	const patterns = [
		...(pnpm === undefined ? [] : yield* Effect.fromResult(pnpmWorkspacePatterns(pnpm))),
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

export function packageOf(packages: readonly WorkspacePackage[], path: string): WorkspacePackage | undefined {
	const owners = packages.filter((candidate) => path.startsWith(`${candidate.directory}/`));
	return owners.toSorted((left, right) => right.directory.length - left.directory.length)[0];
}
