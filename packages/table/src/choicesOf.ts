import { View } from "effect/ui";
import type { Cell } from "#ReadColumn.ts";
import { textOf } from "#textOf.ts";

export function choicesOf<M>({ content, list, text = "" }: Partial<Cell<M>> = {}) {
	if (list === undefined) {
		return [text];
	}
	const drawn = View.children([content]);
	return drawn.length === list.length ? drawn.map((node) => textOf([node])) : list.map(String);
}
