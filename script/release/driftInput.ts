import { Effect, FileSystem, Path } from "effect";
import { catalogEntries } from "@shivaedev/quality/catalogEntries.ts";
import type { ReleasePlan, WorkspacePackage } from "@shivaedev/releases/model.ts";
import { type Declarations, type Drift, declarationChanges, declarationFields, driftChangeset } from "#lib/declarationChanges.ts";
import { publishedManifest } from "#release/publishedManifest.ts";
import { sourceChanged } from "#release/sourceChanged.ts";

const CATALOG = "catalog:";
const WORKSPACE = "workspace:";
const noDrift: readonly Drift[] = [];

export const driftInput = Effect.fn("Release.driftInput")(function* (
	root: string,
	packages: readonly WorkspacePackage[],
	plan: ReleasePlan,
	raised?: ReadonlySet<string>,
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
		Effect.fn("Release.packageDrift")(function* (pkg) {
			const { manifest } = pkg;
			const published = yield* publishedManifest(root, manifest.name, manifest.version);
			if (published === undefined) {
				return noDrift;
			}
			const current: Declarations = Object.fromEntries(
				declarationFields.map((field) => [
					field,
					Object.fromEntries(Object.entries(manifest[field] ?? {}).map(([name, specifier]) => [name, packed(name, specifier)])),
				]),
			);
			if (declarationChanges(published, current).length > 0) {
				return [{ kind: "declarations", name: manifest.name }] satisfies Drift[];
			}
			// A release that stands since before the change leaves it for the next one.
			const publishes = raised === undefined || raised.has(manifest.name);
			return publishes && (yield* sourceChanged(root, pkg)) ? ([{ kind: "source", name: manifest.name }] satisfies Drift[]) : noDrift;
		}),
		{ concurrency: 8 },
	);
	return driftChangeset(drift.flat());
});
