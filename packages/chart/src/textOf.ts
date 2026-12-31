import { View } from "effect/ui";
import type { Content } from "#ChartOptions.ts";

// Several details are a line each.
export function linesOf<M>(content: Content<M>): readonly Content<M>[] {
	return Array.isArray(content) ? content.filter((line) => line !== null && line !== undefined && line !== false) : [content];
}

function wordsOf<M>(line: Content<M>) {
	const texts = View.children([line]).flatMap((node) => [...View.nodes(node)].flatMap((each) => (each._tag === "Text" ? [each.text] : [])));
	return texts.join(" ").replaceAll(/\s+/gu, " ").trim();
}

// As it is read aloud. Two elements beside each other are two words.
export function textOf<M>(content: Content<M>) {
	return linesOf(content)
		.map(wordsOf)
		.filter((words) => words !== "")
		.join(", ");
}
