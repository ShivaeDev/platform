import { posix } from "node:path";
import { Effect, Result } from "effect";
import { pnpmWorkspaceList } from "#imports/pnpmWorkspaceList.ts";
import { workspacePackages } from "#imports/workspace.ts";
import type { FilesystemFailure } from "#inventory/filesystem.ts";
import { type ManifestReadFailure, readPackageManifest } from "#manifestInventory.ts";
import { DEPENDENCY_FIELDS, dependencyNames, entryPointsOf, isApplication, PLATFORM } from "#manifests/entryPoints.ts";
import { describeCopies, duplicateCopies } from "#manifests/lockfileCopies.ts";
import { nearestWorkspace } from "#nearestWorkspace.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import { defineRule, type Finding, type RuleInputs } from "#rule.ts";

const HOISTED = "@shivaedev/*";

const HOIST_KEY = "publicHoistPattern";

const HOIST_LINE = `${HOIST_KEY}: ["${HOISTED}"]`;

const hoistFindings = Effect.fn("Manifests.hoistFindings")(function* (
	inputs: Pick<RuleInputs, "readText" | "root">,
	manifestPath: string,
	directory: string,
): Effect.fn.Return<readonly Finding[], FilesystemFailure> {
	const workspace = yield* nearestWorkspace(inputs, directory);
	const target = workspace?.file ?? posix.join(directory, "pnpm-workspace.yaml");
	const repair = `Add \`${HOIST_LINE}\` to ${target} so the pieces platform brings resolve by their own names.`;
	if (workspace === undefined) {
		return [{ file: manifestPath, message: `Depends on "${PLATFORM}" without a pnpm-workspace.yaml. ${repair}`, subject: HOIST_KEY }];
	}
	const parsed = pnpmWorkspaceList(workspace.text, HOIST_KEY);
	if (Result.isFailure(parsed)) {
		return [{ file: workspace.file, message: `${parsed.failure.message}. Write ${HOIST_LINE}.`, subject: HOIST_KEY }];
	}
	if (parsed.success.includes(HOISTED)) {
		return [];
	}
	return [
		{ file: manifestPath, message: `Depends on "${PLATFORM}", but ${workspace.file} does not hoist ${HOISTED}. ${repair}`, subject: HOIST_KEY },
	];
});

const duplicateFindings = Effect.fn("Manifests.duplicateFindings")(function* (
	inputs: Pick<RuleInputs, "readText">,
	manifestPath: string,
	directory: string,
	manifest: PackageManifest | undefined,
	workspace: ReadonlyMap<string, string>,
): Effect.fn.Return<readonly Finding[], ManifestReadFailure> {
	const entryPoints = (yield* entryPointsOf(inputs, directory, manifest, workspace)).filter(({ declared }) => declared);
	return DEPENDENCY_FIELDS.flatMap((field) =>
		dependencyNames(manifest, field).flatMap((name) => {
			const entry = entryPoints.find((candidate) => candidate.provides.has(name));
			return entry === undefined
				? []
				: [
						{
							file: manifestPath,
							message: `Lists "${name}" in ${field} beside "${entry.name}", which already brings it. Remove "${name}" from ${field} and keep importing it by its own name.`,
							subject: name,
						},
					];
		}),
	);
});

const SCOPE = "@shivaedev/";

const copyFindings = Effect.fn("Manifests.copyFindings")(function* (
	inputs: Pick<RuleInputs, "readText" | "root">,
	manifestPath: string,
	directory: string,
): Effect.fn.Return<readonly Finding[], FilesystemFailure> {
	const workspace = yield* nearestWorkspace(inputs, directory);
	const lockDirectory = workspace === undefined ? directory : posix.dirname(workspace.file);
	const lockPath = posix.join(lockDirectory, "pnpm-lock.yaml");
	const text = yield* inputs.readText(lockPath);
	if (text === undefined) {
		return [];
	}
	const importer = posix.relative(lockDirectory, directory) || ".";
	const found = duplicateCopies(lockPath, text, importer, SCOPE);
	if (Result.isFailure(found)) {
		return [{ file: lockPath, message: found.failure.message, subject: "pnpm-lock.yaml" }];
	}
	return found.success.map((duplicate) => ({ file: manifestPath, message: describeCopies(lockPath, duplicate), subject: duplicate.name }));
});

export const manifestsApplication = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const packages = yield* workspacePackages(inputs);
			const workspace = new Map(packages.map((owner) => [owner.name, owner.directory]));
			const directories = [".", ...packages.map((owner) => owner.directory)];
			const findings = yield* Effect.forEach(
				directories,
				(directory) =>
					Effect.gen(function* () {
						const manifestPath = posix.join(directory, "package.json");
						const manifest = yield* readPackageManifest(inputs.readText, manifestPath);
						if (!isApplication(manifest)) {
							return [];
						}
						return [
							...(yield* hoistFindings(inputs, manifestPath, directory)),
							...(yield* duplicateFindings(inputs, manifestPath, directory, manifest, workspace)),
							...(yield* copyFindings(inputs, manifestPath, directory)),
						];
					}),
				{ concurrency: "unbounded" },
			);
			return findings.flat();
		}),
	description: `An application, a package that depends on ${PLATFORM}, hoists ${HOISTED} in its nearest pnpm-workspace.yaml, lists no package beside the entry point that already brings it, and resolves each ${SCOPE}* package at one version in its pnpm-lock.yaml.`,
	id: "manifests/application",
});
