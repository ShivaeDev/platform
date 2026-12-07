import { Effect } from "effect";
import type { ChangesetConfig } from "#config.ts";
import { ChangesetError } from "#error.ts";
import type { Bump, PackageManifest, Release, ReleasePlan, Source, WorkspacePackage } from "#model.ts";
import { nextVersion } from "#nextVersion.ts";
import { type Changeset, parseChangeset } from "#parser.ts";
import { readHistory } from "#readHistory.ts";
import { readWorkspace } from "#workspace.ts";

const rank = { major: 2, minor: 1, patch: 0 };
export function publishedDependencies(manifest: PackageManifest): readonly string[] {
	return Object.keys({ ...manifest.dependencies, ...manifest.optionalDependencies, ...manifest.peerDependencies });
}
function isDependencyShell({ json, manifest }: WorkspacePackage) {
	const exports = json.exports;
	return !manifest.private && typeof exports === "object" && exports !== null && Object.keys(exports).join() === "./package.json";
}
function raiseShells(packages: readonly WorkspacePackage[], changesets: readonly Changeset[], bumps: Map<string, Bump>) {
	const breaking = new Set(
		changesets.flatMap(({ entries }) => entries.filter((entry) => entry.section === "Breaking").map((entry) => entry.package)),
	);
	const breakingDependencies = new Map<string, string[]>();
	for (const pkg of packages.filter(isDependencyShell)) {
		const names = publishedDependencies(pkg.manifest).filter((name) => breaking.has(name));
		const bump = bumps.get(pkg.manifest.name);
		if (!(names.length > 0 && bump !== undefined)) {
			continue;
		}
		breakingDependencies.set(pkg.manifest.name, names.toSorted());
		bumps.set(pkg.manifest.name, rank[bump] < rank.minor ? "minor" : bump);
	}
	return breakingDependencies;
}
const requestedBumps = Effect.fn("Changesets.requestedBumps")(function* (packages: readonly WorkspacePackage[], changesets: readonly Changeset[]) {
	const bumps = new Map<string, Bump>();
	for (const changeset of changesets) {
		for (const [name, bump] of Object.entries(changeset.packages)) {
			yield* validateRequest(packages, name, bump, changeset);
			const previous = bumps.get(name);
			if (previous === undefined || rank[bump] > rank[previous]) {
				bumps.set(name, bump);
			}
		}
	}
	return bumps;
});
const validateRequest = Effect.fn("Changesets.validateRequest")(function* (
	packages: readonly WorkspacePackage[],
	name: string,
	bump: Bump,
	changeset: Changeset,
) {
	const pkg = packages.find((candidate) => candidate.manifest.name === name);
	if (pkg === undefined) {
		return yield* new ChangesetError({
			message: `${changeset.name}: unknown package ${name}; fix the name or include its directory in config.packages.`,
		});
	}
	if (pkg.manifest.private) {
		return yield* new ChangesetError({ message: `${changeset.name}: ${name} is private; remove it from release frontmatter.` });
	}
	yield* nextVersion(name, pkg.manifest.version, bump);
	if (pkg.manifest.version.startsWith("0.") && bump === "major") {
		return yield* new ChangesetError({
			message: `${changeset.name}: ${name} has a major bump but is a 0.x package; use minor for breaking changes before 1.0.`,
		});
	}
	const needsMinor = changeset.entries.some((entry) => entry.package === name && (entry.section === "Added" || entry.section === "Breaking"));
	if (pkg.manifest.version.startsWith("0.") && needsMinor && rank[bump] < rank.minor) {
		return yield* new ChangesetError({
			message: `${changeset.name}: ${name} has a ${bump} bump but its sections require at least minor; use minor for Added or Breaking before 1.0.`,
		});
	}
});
const validateDependencies = Effect.fn("Changesets.validateDependencies")(function* (
	packages: readonly WorkspacePackage[],
	previousPackages: readonly WorkspacePackage[],
) {
	const names = new Set(packages.map((pkg) => pkg.manifest.name));
	const removed = new Set(previousPackages.filter((pkg) => !names.has(pkg.manifest.name)).map((pkg) => pkg.manifest.name));
	for (const { manifest } of packages.filter((pkg) => !pkg.manifest.private)) {
		for (const field of ["dependencies", "optionalDependencies", "peerDependencies"] as const) {
			for (const [name, range] of Object.entries(manifest[field] ?? {})) {
				if (removed.has(name) || (range.startsWith("workspace:") && !names.has(name))) {
					return yield* new ChangesetError({
						message: `${manifest.name} depends on removed package ${name}; remove or replace this published dependency before planning a release.`,
					});
				}
			}
		}
	}
});
export const computePlan = Effect.fn("Changesets.computePlan")(function* (
	packages: readonly WorkspacePackage[],
	sources: readonly Source[],
	previousPackages: readonly WorkspacePackage[] = [],
	config: ChangesetConfig = {},
) {
	yield* validateDependencies(packages, previousPackages);
	const changesets = yield* Effect.forEach(sources, (source) => Effect.fromResult(parseChangeset(source)));
	const bumps = yield* requestedBumps(packages, changesets);
	let changed = true;
	while (changed) {
		changed = false;
		for (const { manifest } of packages) {
			if (!(!(manifest.private || bumps.has(manifest.name)) && publishedDependencies(manifest).some((name) => bumps.has(name)))) {
				continue;
			}
			bumps.set(manifest.name, "patch");
			changed = true;
		}
	}
	const breakingDependencies = raiseShells(packages, changesets, bumps);
	const releases: Release[] = [];
	for (const [name, bump] of [...bumps].sort(([left], [right]) => left.localeCompare(right))) {
		const pkg = packages.find((candidate) => candidate.manifest.name === name);
		if (pkg === undefined) {
			return yield* new ChangesetError({ message: `Package ${name} disappeared while planning.` });
		}
		const forwarded = breakingDependencies.get(name);
		releases.push({
			...(forwarded === undefined ? {} : { breakingDependencies: forwarded }),
			bump,
			directory: pkg.directory,
			from: pkg.manifest.version,
			name,
			to: yield* nextVersion(name, pkg.manifest.version, bump, config.versionFloors?.[name]),
		});
	}
	return { changesets: [...sources].sort((left, right) => left.name.localeCompare(right.name)), releases } satisfies ReleasePlan;
});
export function summarizePlan(plan: ReleasePlan): string {
	return plan.releases.length === 0
		? "No pending releases."
		: plan.releases.map((release) => `${release.name}: ${release.from} -> ${release.to} (${release.bump})`).join("\n");
}
export const planRelease = Effect.fn("Changesets.planRelease")(function* (root: string, config: ChangesetConfig = {}) {
	const workspace = yield* readWorkspace(root, config);
	const before = yield* readHistory(root, config);
	return yield* computePlan(workspace.packages, workspace.changesets, before.packages, config);
});
