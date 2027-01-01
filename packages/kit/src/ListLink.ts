import type { Html } from "effect/ui/html";
import { type RowWords, rowWords } from "#rowWords.ts";

export interface ListLinkOptions<M> extends RowWords<M> {
	readonly href: string;
}

// A row that leads to a page, in a list or in the menu that slides in on a phone.
export function ListLink<M>(h: Html.H<M>, words: string, { href, ...said }: ListLinkOptions<M>) {
	const { attributes, contents } = rowWords(h, words, said, true);
	return h.a
		.class("kit-list-row")
		.attrs({ ...attributes, href })
		.children(...contents);
}
