import { written } from "#Draft.ts";
import { addToDraft } from "#draft/change.ts";
import { joined } from "#draft/joined.ts";

// Adds words to what somebody writes and puts them there: what a recording heard, what was shared, how a correction begins. With `sends` the whole
// message goes out at once.
export function fillDraft(key: string, words: string, { sends = false }: { readonly sends?: boolean } = {}) {
	return addToDraft(key, ({ fills, text, went }) => ({ ...written(joined(text, words), fills + 1, sends), went }));
}
