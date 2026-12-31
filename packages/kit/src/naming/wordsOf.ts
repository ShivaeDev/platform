import { View } from "effect/ui";

interface Finished {
	readonly content: readonly View.Node<unknown, unknown>[] | undefined;
	readonly elementAttrs: Readonly<Record<string, string>>;
}

// What a finished button is called: what a screen reader says, or what stands on it.
export function wordsOf({ content = [], elementAttrs }: Finished): string {
	return elementAttrs["aria-label"] ?? content.map(View.textOf).join("");
}
