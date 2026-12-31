import type { Html } from "effect/ui/html";
import { type BoxOptions, markedBox } from "#pressing/markedBox.ts";

export function Checkbox<M, A = never, R = never>(h: Html.H<M>, words: string, options: BoxOptions<M, A, R> = {}) {
	return markedBox(h, words, options, "kit-checkbox");
}
