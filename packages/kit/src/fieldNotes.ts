import type { Html } from "effect/ui/html";

export interface FieldNotes {
	readonly error?: string | undefined;
	readonly hint?: string | undefined;
	readonly name: string;
}

export function fieldNotes<M>(h: Html.H<M>, { error, hint, name }: FieldNotes) {
	const notes = [
		hint === undefined ? undefined : { id: h.id(name, "hint"), look: "kit-hint", words: hint },
		error === undefined ? undefined : { id: h.id(name, "error"), look: "kit-error", words: error },
	].filter((note) => note !== undefined);
	return {
		describedBy: notes.length === 0 ? undefined : notes.map(({ id }) => id).join(" "),
		drawn: notes.map(({ id, look, words }) => h.p.class(look).attr("id", id).key(id).children(words)),
	};
}
