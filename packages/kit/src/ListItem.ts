import type { Html } from "effect/ui/html";
import { idOf } from "#naming/idOf.ts";
import type { RowWords } from "#rowWords.ts";

// A row of a list that is about one thing, with what somebody can do to it. Returns the box for its buttons. A screen reader says the name
// before each of them, so the "Remove" of one row is not the "Remove" of the next.
export function ListItem<M>(h: Html.H<M>, name: string, { hint, icon, value }: RowWords<M> = {}) {
	const id = idOf(h, "item", name);
	return h.div.class("kit-row").forward((actions) =>
		h.div
			.class("kit-row kit-list-item")
			.attrs({ "aria-labelledby": id, role: "group" })
			.children(
				icon ? icon(h) : undefined,
				h.div
					.class("kit-list-words")
					.children(
						h.div(h.div.class("kit-list-label").attr("id", id).children(name), hint && h.div.class("kit-list-hint").children(hint)),
						value && h.div.class("kit-list-value").children(value),
					),
				actions,
			),
	);
}
