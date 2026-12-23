import { Graph } from "effect";

function byPath(left: string, right: string): number {
	return left.localeCompare(right);
}

export function cyclicComponents(adjacency: ReadonlyMap<string, readonly string[]>): readonly (readonly string[])[] {
	const nodes = [...new Set([...adjacency].flatMap(([from, to]) => [from, ...to]))];
	const graph = Graph.directed<string, undefined>((mutable) => {
		const indexes = new Map(nodes.map((node) => [node, Graph.addNode(mutable, node)]));
		for (const [from, targets] of adjacency) {
			for (const to of targets) {
				Graph.addEdge(mutable, indexes.get(from) ?? 0, indexes.get(to) ?? 0, undefined);
			}
		}
	});
	return Graph.stronglyConnectedComponents(graph)
		.map((component) => component.flatMap((index) => nodes[index] ?? []).sort(byPath))
		.filter(([first = "", ...others]) => others.length > 0 || adjacency.get(first)?.includes(first) === true)
		.sort(([left = ""], [right = ""]) => byPath(left, right));
}
