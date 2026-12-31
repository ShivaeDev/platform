import { View } from "effect/ui";
import type { Content } from "#Look.ts";

// A component keeps its state by its key among all that a table draws. Each cell adds its own place to that key, so a menu
// needs none, and the same one may stand in a column and in the phone's look.
export function ownKeys<M>(content: Content<M>, place: string) {
	function own(node: View.Node<M, unknown>): View.Node<M, unknown> {
		if (node._tag === "Child") {
			// Those that a component binds or composes itself have their place already.
			return node.bound === undefined && node.owner === undefined ? { ...node, key: `${place} ${node.key}` } : node;
		}
		if (node._tag !== "Element") {
			return node;
		}
		const children = node.children.map(own);
		return children.every((child, at) => child === node.children[at]) ? node : { ...node, children };
	}
	return typeof content === "string" ? content : View.children([content]).map(own);
}
