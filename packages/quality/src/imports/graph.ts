import { relative } from "node:path";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { Endpoint } from "#imports/Endpoint.ts";
import { type ImportKind, importSites } from "#imports/sites.ts";
import { importTargets } from "#imports/targets.ts";
import { type WorkspacePackage, workspacePackages } from "#imports/workspace.ts";
import { ignoredAmong } from "#inventory/ignoredAmong.ts";
import { posix } from "#inventory/ignoreScope.ts";
import { linesOf } from "#inventory/linesOf.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";

export interface ImportEdge {
	readonly from: string;
	readonly kind: ImportKind;
	readonly line: number;
	readonly specifier: string;
	readonly to: Endpoint;
	readonly type: boolean;
}

export interface ImportGraph {
	readonly edges: readonly ImportEdge[];
	// Imports of the modules git ignores that the sources reach, such as generated output: rules follow them but never report them. A type import is erased there: a generated client checks itself against its module with one.
	readonly ignoredEdges: readonly ImportEdge[];
	readonly ignoredModules: readonly string[];
	readonly modules: readonly string[];
	readonly packages: readonly WorkspacePackage[];
}

const MODULE = /\.[cm]?[jt]sx?$/u;

const NODE_MODULES = /(?:^|\/)node_modules\//u;

function unlisted(listed: ReadonlySet<string>, edges: readonly ImportEdge[]): readonly string[] {
	const paths = edges.flatMap((edge) => (edge.to.kind === "file" ? [edge.to.path] : []));
	return [...new Set(paths)].filter((path) => !listed.has(path) && MODULE.test(path) && !NODE_MODULES.test(path) && !path.startsWith("../"));
}

const edgesFrom = Effect.fn("Imports.edgesFrom")(function* (inputs: RuleInputs, files: readonly SourceFile[]) {
	const compiler = yield* Compiler;
	const trees = yield* compiler.sourceTrees(files);
	const sites = [...trees].flatMap(([{ path }, tree]) =>
		importSites(tree).map(({ kind, line, specifier, type }) => ({ from: path, kind, line, specifier, type })),
	);
	const targets = yield* importTargets(inputs.root, sites);
	return {
		edges: sites.flatMap((site, index): readonly ImportEdge[] => {
			const to = targets[index];
			return to === undefined ? [] : [{ ...site, to }];
		}),
		modules: [...trees.keys()].map((file) => file.path),
	};
});

const ignoredReach = Effect.fn("Imports.ignoredReach")(function* (inputs: RuleInputs, edges: readonly ImportEdge[]) {
	const listed = new Set(inputs.files);
	const modules: string[] = [];
	const followed: ImportEdge[] = [];
	for (let frontier = unlisted(listed, edges); frontier.length > 0; frontier = unlisted(listed, followed)) {
		const ignored = (yield* ignoredAmong(inputs, frontier)).map((path) => posix(relative(inputs.root, path)));
		for (const path of frontier) {
			listed.add(path);
		}
		const files = yield* Effect.forEach(ignored, (path) =>
			Effect.map(inputs.readText(path), (text) => (text === undefined ? [] : [{ lines: linesOf(text), path, text }])),
		);
		modules.push(...ignored);
		followed.push(...(yield* edgesFrom(inputs, files.flat())).edges);
	}
	return { ignoredEdges: followed.filter(({ type }) => !type), ignoredModules: modules };
});

const build = Effect.fn("Imports.build")(function* (inputs: RuleInputs) {
	const walked = yield* edgesFrom(inputs, inputs.sources);
	if (walked.modules.length === 0) {
		return yield* Effect.die(
			new Error(
				"the import graph covers no modules: the sources hold no TypeScript or JavaScript module. Point `sources` at the TypeScript or JavaScript code.",
			),
		);
	}
	return { ...walked, ...(yield* ignoredReach(inputs, walked.edges)), packages: yield* workspacePackages(inputs) };
});

type Graph = ReturnType<typeof build>;
const graphs = new WeakMap<readonly SourceFile[], Effect.Effect<ImportGraph, Effect.Error<Graph>, Effect.Services<Graph>>>();

// Import rules run on one scan, so they share the graph built from its sources.
export const importGraph = Effect.fn("Imports.importGraph")(function* (inputs: RuleInputs) {
	const known = graphs.get(inputs.sources);
	if (known !== undefined) {
		return yield* known;
	}
	const graph = yield* Effect.cached(build(inputs));
	graphs.set(inputs.sources, graph);
	return yield* graph;
});

export const ignoredModules = Effect.fn("Imports.ignoredModules")(function* (inputs: RuleInputs) {
	return inputs.sources.some((file) => MODULE.test(file.path)) ? (yield* importGraph(inputs)).ignoredModules : [];
});
