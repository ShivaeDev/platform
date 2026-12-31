import { View } from "effect/ui";
import type { Content } from "#Look.ts";

const OWN_LINE: ReadonlySet<string> = new Set(["br", "div", "li", "p", "small"]);

function isLine<M>(node: View.Node<M, unknown> | undefined) {
	return node?._tag === "Element" && OWN_LINE.has(node.tag);
}

function textOfAll<M>(nodes: readonly View.Node<M, unknown>[]): string {
	return nodes.reduce((read, node, place) => {
		const before = nodes[place - 1];
		const apart = isLine(before) || isLine(node) || (before?._tag !== "Text" && node._tag !== "Text");
		return `${read}${apart ? " " : ""}${node._tag === "Element" ? textOfAll(node.children) : View.textOf(node)}`;
	}, "");
}

// Most cells are one text in a link or a badge, and a long table has thousands of them.
function onlyText<M>(nodes: readonly View.Node<M, unknown>[]): string | undefined {
	const [node] = nodes;
	if (node === undefined || nodes.length > 1) {
		return undefined;
	}
	if (node._tag === "Element") {
		return onlyText(node.children);
	}
	return node._tag === "Text" ? node.text : undefined;
}

// As a person reads it: `["#", h.b("12")]` is one word, and two badges are two.
export function textOf<M>(content: Content<M>) {
	if (typeof content === "string") {
		return content;
	}
	const nodes = View.children([content]);
	return onlyText(nodes) ?? textOfAll(nodes).replace(/\s+/gu, " ").trim();
}
