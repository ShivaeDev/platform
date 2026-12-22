import { Effect } from "effect";
import { buildModules } from "#buildModules.ts";
import { bundlerTargets } from "#bundlerTargets.ts";
import { Compiler } from "#compiler/service.ts";
import { importGraph } from "#imports/graph.ts";
import type { PackageLayout } from "#naming/packageLayout.ts";
import type { RuleInputs } from "#rule.ts";
import { spawnedEntries } from "#spawnedEntries.ts";

function scriptsByPackage(layout: PackageLayout): ReadonlyMap<string, readonly string[]> {
	const scripts = new Map<string, string[]>();
	for (const script of layout.scripts) {
		const roots = [...layout.names.keys()].filter((folder) => folder === "" || script.startsWith(`${folder}/`));
		const directory = roots.toSorted((left, right) => right.length - left.length)[0] ?? "";
		scripts.set(directory, [...(scripts.get(directory) ?? []), script]);
	}
	return scripts;
}

function reachable(roots: readonly string[], importsOf: (path: string) => readonly string[]): ReadonlySet<string> {
	// A Set visits what is added while it is read, so the imports of imports follow.
	const visited = new Set(roots);
	for (const path of visited) {
		for (const imported of importsOf(path)) {
			visited.add(imported);
		}
	}
	return visited;
}

export interface ReachableBuilds {
	readonly entries: ReadonlySet<string>;
	readonly externals: ReadonlyMap<string, ReadonlySet<string>>;
}

export const reachableBuilds = Effect.fn("Builds.reachableBuilds")(function* (inputs: RuleInputs, layout: PackageLayout) {
	const compiler = yield* Compiler;
	const trees = new Map([...(yield* compiler.sourceTrees(inputs.sources))].map(([{ path }, tree]) => [path, tree]));
	const modules = buildModules(trees, yield* importGraph(inputs));
	const entries = new Set<string>();
	const externals = new Map<string, ReadonlySet<string>>();
	for (const [directory, scripts] of scriptsByPackage(layout)) {
		// The compiler names every file from the repository's root, so a build runs in its package's folder below it.
		const cwd = `/${directory}`;
		const targets = [...reachable(scripts, modules.importsOf)].flatMap((path) => {
			const tree = trees.get(path);
			const bundled = modules.building.has(path) && tree !== undefined ? bundlerTargets(tree, cwd, modules) : { entries: [], externals: [] };
			return tree === undefined ? [] : [{ entries: [...bundled.entries, ...spawnedEntries(tree, cwd)], externals: bundled.externals }];
		});
		for (const entry of targets.flatMap((target) => target.entries.map((path) => path.slice(1))).filter((path) => trees.has(path))) {
			entries.add(entry);
		}
		externals.set(directory, new Set(targets.flatMap((target) => target.externals)));
	}
	return { entries, externals } satisfies ReachableBuilds;
});
