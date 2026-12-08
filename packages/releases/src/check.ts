import { Effect } from "effect";
import { checkPackageFiles } from "#checkPackageFiles.ts";
import { checkReleaseCoverage } from "#checkReleaseCoverage.ts";
import type { ChangesetConfig } from "#config.ts";
import { ReleaseError } from "#error.ts";
import type { Source, Workspace } from "#model.ts";
import { packageAttribution } from "#packageAttribution.ts";
import { type Changeset, parseChangeset } from "#parser.ts";
import { computePlan } from "#planner.ts";
import { previousPackage } from "#previousPackage.ts";
import { readHistory } from "#readHistory.ts";
import { validateRelease } from "#validateRelease.ts";
import { readWorkspace } from "#workspace.ts";

const validateInputs = Effect.fn("Releases.validateInputs")(function* (before: readonly Source[], pending: readonly Source[]) {
	for (const source of before) {
		const preserved = pending.find((item) => item.name === source.name);
		const unchanged =
			preserved !== undefined
			&& (preserved.text === source.text
				|| (!packageAttribution.test(source.text) && preserved.text.replaceAll(new RegExp(packageAttribution, "gmu"), "- ") === source.text));
		if (preserved !== undefined && !unchanged) {
			return yield* new ReleaseError({
				message: `${source.name}: a release keeps the changesets it leaves pending unchanged; edit them in a separate pull request.`,
			});
		}
	}
});

const parseDeclarations = Effect.fn("Releases.parseDeclarations")(function* (before: Workspace, after: Workspace) {
	return yield* Effect.forEach(
		[...before.changesets.filter((source) => !after.changesets.some((pending) => pending.name === source.name)), ...after.changesets],
		(source) => Effect.fromResult(parseChangeset(source)),
	);
});

function bumpedPackages(before: Workspace, after: Workspace, declarations: readonly Changeset[]) {
	return after.packages.filter((pkg) => {
		const old = previousPackage(before, declarations, pkg);
		return old === undefined ? !pkg.manifest.private && pkg.manifest.version !== "0.0.0" : old.manifest.version !== pkg.manifest.version;
	});
}

export const planDiff = Effect.fn("Releases.planDiff")(function* (before: Workspace, after: Workspace, config: ChangesetConfig = {}) {
	const declarations = yield* parseDeclarations(before, after);
	const packages = after.packages.map((pkg) => ({
		...pkg,
		manifest: { ...pkg.manifest, version: previousPackage(before, declarations, pkg)?.manifest.version ?? "0.0.0" },
	}));
	// Only a release consumes the changesets it deletes; outside one, a deleted pending changeset is withdrawn.
	const consumed =
		bumpedPackages(before, after, declarations).length > 0
			? before.changesets.filter((source) => !after.changesets.some((pending) => pending.name === source.name))
			: [];
	return yield* computePlan(packages, consumed, before.packages, config);
});

export const validateDiff = Effect.fn("Releases.validateDiff")(function* (before: Workspace, after: Workspace, config: ChangesetConfig = {}) {
	yield* checkPackageFiles(after.packages);
	const plan = yield* planDiff(before, after, config);
	const declarations = yield* parseDeclarations(before, after);
	for (const old of before.packages) {
		const replacement = after.packages.find((pkg) => pkg.directory === old.directory);
		const name = new RegExp(`(?<![\\w@/.-])${RegExp.escape(old.manifest.name)}(?![\\w/-]|\\.[\\w.-])`, "u");
		if (
			!(
				after.packages.some((pkg) => pkg.manifest.name === old.manifest.name)
				|| declarations.some(
					(changeset) =>
						after.packages.some((pkg) => Object.hasOwn(changeset.packages, pkg.manifest.name))
						&& (replacement === undefined || Object.hasOwn(changeset.packages, replacement.manifest.name))
						&& changeset.entries.some((entry) => entry.section === "Breaking" && name.test(entry.text)),
				)
			)
		) {
			return yield* new ReleaseError({
				message: `${old.manifest.name}: declare its rename or removal in .changeset/<name>.md with a ### Breaking entry naming ${old.manifest.name}. For a rename, name the new package and its bump in frontmatter; for a removal, name a remaining package and its bump. Keep released changelog history unchanged.`,
			});
		}
	}
	const bumped = bumpedPackages(before, after, declarations);
	if (bumped.length === 0) {
		for (const pkg of after.packages) {
			const old = previousPackage(before, declarations, pkg);
			if ((old?.changelog ?? "# Changelog\n") !== pkg.changelog) {
				return yield* new ReleaseError({
					message: `${pkg.manifest.name}: CHANGELOG.md changes require a version bump; add .changeset/<name>.md and run releases apply.`,
				});
			}
		}
		return;
	}
	if (plan.releases.length === 0) {
		return yield* new ReleaseError({
			message: "A release needs deleted pending changesets from the base; restore versions and run releases apply.",
		});
	}
	// A release must reproduce its notes from main's changesets, so it may consume them but not rewrite the ones it leaves pending.
	yield* validateInputs(before.changesets, after.changesets);
	yield* validateRelease(before, after, declarations, plan);
});

export const checkRepository = Effect.fn("Releases.checkRepository")(function* (root: string, config: ChangesetConfig = {}, reference?: string) {
	const after = yield* readWorkspace(root, config);
	yield* computePlan(after.packages, after.changesets, [], config);
	const before = yield* readHistory(root, config, reference);
	yield* validateDiff(before, after, config);
	yield* checkReleaseCoverage(root, yield* planDiff(before, after, config), after.changesets, reference);
});
