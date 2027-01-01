import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { packageNameOf } from "#imports/packageName.ts";
import { importSites } from "#imports/sites.ts";
import { installedManifest } from "#manifests/entryPoints.ts";
import { CAPACITOR, nativeOnlyPlugins } from "#manifests/nativeOnlyPlugins.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";

const SCOPE = "@shivaedev/";

interface Member {
	readonly directory: string;
	readonly manifest: PackageManifest;
	readonly sources: readonly SourceFile[];
}

export const companionsOf = Effect.fn("Manifests.companionsOf")(function* (
	inputs: Pick<RuleInputs, "readText">,
	directory: string,
	specifier: string,
	workspace: ReadonlyMap<string, string>,
) {
	const name = packageNameOf(specifier);
	const installed = name.startsWith(SCOPE) ? yield* installedManifest(inputs, directory, name, workspace) : undefined;
	return installed?.companions?.[`.${specifier.slice(name.length)}`] ?? [];
});

// Some modules need packages that only a tool outside the import graph reads from the application's own manifest. The package that holds
// the module names them in the companions of its package.json, so they count as used exactly where the module is imported.
export const companionDependencies = Effect.fn("Manifests.companionDependencies")(function* (
	inputs: Pick<RuleInputs, "readText">,
	{ directory, manifest, sources }: Member,
	workspace: ReadonlyMap<string, string>,
) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(sources.filter(({ text }) => text.includes(SCOPE)));
	const imported = [...trees.values()].flatMap(importSites).filter(({ specifier, type }) => !type && specifier.startsWith(SCOPE));
	const modules = [...new Set(imported.map(({ specifier }) => specifier))];
	const companions = yield* Effect.forEach(modules, (specifier) => companionsOf(inputs, directory, specifier, workspace));
	const needed = new Set(companions.flat());
	return [...needed, ...(needed.has(CAPACITOR) ? yield* nativeOnlyPlugins(inputs, directory, manifest, workspace) : [])];
});
