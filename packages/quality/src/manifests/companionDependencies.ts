import { Effect } from "effect";
import { packageNameOf } from "#imports/packageName.ts";
import { specifierSites } from "#imports/specifiers.ts";
import { installedManifest } from "#manifests/entryPoints.ts";
import { CAPACITOR, nativeOnlyPlugins } from "#manifests/nativeOnlyPlugins.ts";
import type { PackageManifest } from "#PackageManifest.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { parse } from "#rules/parse.ts";

const SCOPE = "@shivaedev/";

function importedModules(file: SourceFile): readonly string[] {
	const source = file.text.includes(SCOPE) ? parse(file) : undefined;
	return source === undefined
		? []
		: specifierSites(source)
				.filter(({ specifier, type }) => !type && specifier.startsWith(SCOPE))
				.map(({ specifier }) => specifier);
}

interface Member {
	readonly directory: string;
	readonly manifest: PackageManifest;
	readonly sources: readonly SourceFile[];
}

// Some modules need packages that only a tool outside the import graph reads from the application's own manifest. The package that holds
// the module names them in the companions of its package.json, so they count as used exactly where the module is imported.
export const companionDependencies = Effect.fn("Manifests.companionDependencies")(function* (
	inputs: Pick<RuleInputs, "readText">,
	{ directory, manifest, sources }: Member,
	workspace: ReadonlyMap<string, string>,
) {
	const modules = [...new Set(sources.flatMap(importedModules))];
	const companions = yield* Effect.forEach(modules, (specifier) => {
		const name = packageNameOf(specifier);
		return Effect.map(
			installedManifest(inputs, directory, name, workspace),
			(installed) => installed?.companions?.[`.${specifier.slice(name.length)}`] ?? [],
		);
	});
	const needed = new Set(companions.flat());
	return [...needed, ...(needed.has(CAPACITOR) ? yield* nativeOnlyPlugins(inputs, directory, manifest, workspace) : [])];
});
