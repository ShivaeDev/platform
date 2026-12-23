import { Effect } from "effect";
import { cyclicComponents } from "#imports/cyclicComponents.ts";
import { type ImportEdge, importGraph } from "#imports/graph.ts";
import { shortestPath } from "#imports/shortestPath.ts";
import { defineRule } from "#rule.ts";

function runtimeImports(edges: readonly ImportEdge[]): ReadonlyMap<string, readonly string[]> {
	const imports = new Map<string, string[]>();
	for (const { from, kind, to, type } of edges) {
		if (!type && kind === "import" && to.kind === "file") {
			imports.set(from, [...(imports.get(from) ?? []), to.path]);
		}
	}
	return imports;
}

export const importCycles = defineRule({
	check: Effect.fn("Imports.check")(function* (inputs) {
		const { edges } = yield* importGraph(inputs);
		const imports = runtimeImports(edges);
		return cyclicComponents(imports).map((group) => {
			const [first = ""] = group;
			const loop =
				shortestPath(
					first,
					(module) => imports.get(module) ?? [],
					(module) => module === first,
				) ?? group;
			return {
				count: group.length,
				file: first,
				line: edges.find(({ from, to, type }) => !type && from === first && to.kind === "file" && to.path === loop[1])?.line,
				message: `${group.length} modules import each other at runtime: ${group.join(", ")}. One loop: ${loop.join(" -> ")}. Move what they share into a module that imports neither, or import only types with \`import type\`.`,
			};
		});
	}),
	description: "Modules never import each other in a loop at runtime. A group of modules that reach one another counts once for each module in it.",
	id: "imports/cycles",
	registrable: false,
});
