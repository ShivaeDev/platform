import { Effect } from "effect";
import { cyclicComponents } from "#imports/cyclicComponents.ts";
import { outgoing, walkFrom } from "#imports/fences/reach.ts";
import { importGraph } from "#imports/graph.ts";
import { defineRule } from "#rule.ts";

export const importCycles = defineRule({
	check: Effect.fn("Imports.check")(function* (inputs) {
		const { edges } = yield* importGraph(inputs);
		const imports = outgoing(edges.filter(({ kind, to, type }) => !type && kind === "import" && to.kind === "file"));
		const targets = new Map([...imports].map(([from, list]) => [from, list.flatMap(({ to }) => (to.kind === "file" ? [to.path] : []))]));
		return cyclicComponents(targets).map((group) => {
			const [first = ""] = group;
			const [loop] = walkFrom(first, imports, (to) => (to.kind === "file" && to.path === first ? first : undefined)).reached;
			return {
				count: group.length,
				file: first,
				line: loop?.line,
				message: `${group.length} modules import each other at runtime: ${group.join(", ")}. One loop: ${loop?.path.join(" -> ")}. Move what they share into a module that imports neither, or import only types with \`import type\`.`,
			};
		});
	}),
	description: "Modules never import each other in a loop at runtime. A group of modules that reach one another counts once for each module in it.",
	id: "imports/cycles",
	registrable: false,
});
