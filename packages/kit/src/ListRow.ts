import type { Html } from "effect/ui/html";
import type { AsksFirst, Pressing } from "#pressing/Pressing.ts";
import { pressedButton } from "#pressing/pressedButton.ts";
import { type RowWords, rowWords } from "#rowWords.ts";

export type ListRowOptions<M, A, R> = Pressing<M, A, R> &
	RowWords<M> &
	(AsksFirst | { readonly runs?: never } | { readonly variant?: undefined }) & {
		readonly variant?: "destructive" | undefined;
	};

// A button as wide as its list. Its arrow says that it leads somewhere, so one that does something on the spot has none.
export function ListRow<M, A = never, R = never>(h: Html.H<M>, words: string, options: ListRowOptions<M, A, R> = {}) {
	const { hint, icon, value, variant, ...press } = options;
	const { attributes, contents } = rowWords(h, words, { hint, icon, value }, press.runs === undefined && !press.asks);
	const row = h.button
		.class("kit-list-row")
		.attrs({ "data-variant": variant, ...attributes })
		.children(...contents);
	return pressedButton(h, row, press, { words });
}
