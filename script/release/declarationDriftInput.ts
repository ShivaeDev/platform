import { Effect, FileSystem, Path } from "effect";
import { catalogEntries } from "@shivaedev/quality/catalogEntries.ts";
import type { ReleasePlan, WorkspacePackage } from "@shivaedev/releases/model.ts";
import { type Declarations, declarationChanges, declarationDriftChangeset, declarationFields } from "#lib/declarationChanges.ts";
import { publishedManifest } from "#release/publishedManifest.ts";

const CATALOG = "catalog:";
const WORKSPACE = "workspace:";

export const declarationDriftInput = Effect.fn("Release.declarationDriftInput")(function* (
	root: string,
	packages: readonly WorkspacePackage[],
	plan: ReleasePlan,
) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const catalogs = new Map(
		catalogEntries(yield* fs.readFileString(path.join(root, "pnpm-workspace.yaml"))).entries.map(({ catalog, name, version }) => [
			`${catalog}\n${name}`,
			version,
		]),
	);
	const versions = new Map(packages.map(({ manifest }) => [manifest.name, manifest.version]));
	function packed(name: string, specifier: string) {
		if (specifier.startsWith(CATALOG)) {
			return catalogs.get(`${specifier.slice(CATALOG.length)}\n${name}`) ?? specifier;
		}
		const version = versions.get(name);
		if (!specifier.startsWith(WORKSPACE) || version === undefined) {
			return specifier;
		}
		const range = specifier.slice(WORKSPACE.length);
		if (range === "*") {
			return version;
		}
		return range === "^" || range === "~" ? `${range}${version}` : range;
	}
	const candidates = packages.filter(({ manifest }) => !(manifest.private || plan.releases.some(({ name }) => name === manifest.name)));
	const drift = yield* Effect.forEach(
		candidates,
		Effect.fn("Release.declarationDrift")(function* ({ manifest }) {
			const published = yield* publishedManifest(root, manifest.name, manifest.version);
			if (published === undefined) {
				return [];
			}
			const current: Declarations = Object.fromEntries(
				declarationFields.map((field) => [
					field,
					Object.fromEntries(Object.entries(manifest[field] ?? {}).map(([name, specifier]) => [name, packed(name, specifier)])),
				]),
			);
			return declarationChanges(published, current).length > 0 ? [manifest.name] : [];
		}),
		{ concurrency: 8 },
	);
	return declarationDriftChangeset(drift.flat());
});
