import { Effect } from "effect";
import { checkPackageFiles } from "#checkPackageFiles.ts";
import { checkReleaseCoverage } from "#checkReleaseCoverage.ts";
import { ReleaseError } from "#error.ts";
import type { Workspace } from "#model.ts";
import { type Changeset, parseChangeset } from "#parser.ts";
import { computePlan } from "#planner.ts";
import { previousPackage } from "#previousPackage.ts";
import { readHistory } from "#readHistory.ts";
import { validateRelease } from "#validateRelease.ts";
import { readWorkspace } from "#workspace.ts";

function bumpedPackages(before: Workspace, after: Workspace, declarations: readonly Changeset[]) {
	return after.packages.filter((pkg) => {
		const old = previousPackage(before, declarations, pkg);
		return old === undefined ? !pkg.manifest.private && pkg.manifest.version !== "0.0.0" : old.manifest.version !== pkg.manifest.version;
	});
}

const readDiff = Effect.fn("Releases.readDiff")(function* (before: Workspace, after: Workspace) {
	const deleted = before.changesets.filter((source) => !after.changesets.some((pending) => pending.name === source.name));
	const declarations = yield* Effect.forEach([...deleted, ...after.changesets], (source) => Effect.fromResult(parseChangeset(source)));
	const packages = after.packages.map((pkg) => ({
		...pkg,
		manifest: { ...pkg.manifest, version: previousPackage(before, declarations, pkg)?.manifest.version ?? "0.0.0" },
	}));
	const bumped = bumpedPackages(before, after, declarations).length > 0;
	// Only a release consumes the changesets it deletes; outside one, a deleted pending changeset is withdrawn.
	const plan = yield* computePlan(packages, bumped ? deleted : [], before.packages);
	return { bumped, declarations, plan };
});

export const planDiff = Effect.fn("Releases.planDiff")(function* (before: Workspace, after: Workspace) {
	return (yield* readDiff(before, after)).plan;
});

export const validateDiff = Effect.fn("Releases.validateDiff")(function* (before: Workspace, after: Workspace) {
	yield* checkPackageFiles(after.packages);
	const { bumped, declarations, plan } = yield* readDiff(before, after);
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
	if (!bumped) {
		for (const pkg of after.packages) {
			const old = previousPackage(before, declarations, pkg);
			if ((old?.changelog ?? "# Changelog\n") !== pkg.changelog) {
				return yield* new ReleaseError({
					message: `${pkg.manifest.name}: CHANGELOG.md changes require a version bump; add .changeset/<name>.md and run releases apply.`,
				});
			}
		}
		return plan;
	}
	if (plan.releases.length === 0) {
		return yield* new ReleaseError({
			message: "A release needs deleted pending changesets from the base; restore versions and run releases apply.",
		});
	}
	yield* validateRelease(before, after, declarations, plan);
	return plan;
});

export const checkRepository = Effect.fn("Releases.checkRepository")(function* (root: string, reference?: string) {
	const after = yield* readWorkspace(root);
	yield* computePlan(after.packages, after.changesets, []);
	const before = yield* readHistory(root, reference);
	const plan = yield* validateDiff(before, after);
	yield* checkReleaseCoverage(root, plan, after.changesets, reference);
});
