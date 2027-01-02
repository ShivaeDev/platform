import type { Html } from "effect/ui/html";
import type { Note } from "#test/notes/Store.ts";

export function notebookList<Msg>(h: Html.H<Msg>, notes: readonly Note[]) {
	const names = [...new Set(notes.map(({ notebook }) => notebook))];
	return h.ul
		.attr("aria-label", "Notebooks")
		.children(...names.map((name) => h.li.key(name).children(`${name}: ${notes.filter(({ notebook }) => notebook === name).length}`)));
}
