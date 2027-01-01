import { Option } from "effect";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";

interface Pages<M, C> {
	// Of every page turned so far, so the way back is known.
	readonly cursors: readonly C[];
	readonly label: string;
	readonly next: Option.Option<C>;
	readonly refreshing: boolean;
	// Named on the buttons. Without it the number of the page stands between them.
	readonly things?: string;
	readonly turn: (to: readonly C[]) => M;
}

export function pager<M, C>(h: Html.H<M>, { cursors, label, next, refreshing, things, turn }: Pages<M, C>) {
	function button(word: string, to: Option.Option<readonly C[]>) {
		const words = things === undefined ? word : `${word} ${things}`;
		return Button(h, words, { disabled: Option.isNone(to) || refreshing, variant: "outline" }).on("click", () =>
			Option.getOrUndefined(Option.map(to, turn)),
		);
	}
	return h.nav
		.class("mt-4 flex flex-wrap items-center gap-3")
		.attr("aria-label", label)
		.children(
			button("Previous", cursors.length === 0 ? Option.none() : Option.some(cursors.slice(0, -1))),
			things === undefined && h.span.class("text-muted-foreground text-sm").children(`Page ${cursors.length + 1}`),
			button(
				"Next",
				Option.map(next, (cursor) => [...cursors, cursor]),
			),
		);
}
