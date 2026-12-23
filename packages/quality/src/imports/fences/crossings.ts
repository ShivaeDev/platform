import { type Matcher, matcherOf } from "#imports/fences/matcherOf.ts";
import type { Fence } from "#imports/fences/model.ts";
import { labelOf, outgoing, reachedFrom } from "#imports/fences/reach.ts";
import type { ImportGraph } from "#imports/graph.ts";
import type { WorkspacePackage } from "#imports/workspace.ts";
import { isTestCode } from "#naming/testName.ts";
import type { Finding } from "#rule.ts";

export type FenceGraph = Pick<ImportGraph, "edges" | "ignoredEdges" | "modules">;

export type Crossings = (graph: FenceGraph) => readonly Finding[];

function imported({ edges }: FenceGraph, importer: (path: string) => boolean, to: Matcher) {
	return edges
		.filter((edge) => importer(edge.from) && to(edge.to))
		.map((edge) => ({ file: edge.from, line: edge.line, what: `Imports ${labelOf(edge.to)}` }));
}

function reached({ edges, ignoredEdges, modules }: FenceGraph, importer: (path: string) => boolean, to: Matcher) {
	const edgesFrom = outgoing([...edges, ...ignoredEdges]);
	return modules.filter(importer).flatMap((file) =>
		reachedFrom(file, edgesFrom, to).map(({ line, path, target }) => ({
			file,
			line,
			what: `Reaches ${labelOf(target)} through ${path.join(" -> ")}`,
		})),
	);
}

export function crossingsOf(packages: readonly WorkspacePackage[], fence: Fence): Crossings {
	const from = matcherOf(packages, fence.from);
	const to = matcherOf(packages, fence.prohibition.to);
	const find = fence.prohibition.kind === "import" ? imported : reached;
	function importer(path: string): boolean {
		return !isTestCode(path) && from({ kind: "file", path });
	}
	return (graph) =>
		find(graph, importer, to).map(({ file, line, what }) => ({
			file,
			line,
			message: `${what} across the fence "${fence.name}": ${fence.rationale}`,
			subject: fence.name,
		}));
}
