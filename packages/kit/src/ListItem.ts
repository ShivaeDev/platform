import type { Html } from "effect/ui/html";
import { idOf } from "#naming/idOf.ts";

// A row of a list that is about one thing, with what somebody can do to it. Returns the box for its buttons. A screen reader says the name
// before each of them, so the "Remove" of one row is not the "Remove" of the next.
export function ListItem<M>(h: Html.H<M>, name: string) {
	const id = idOf(h, "item", name);
	return h.div
		.class("kit-row")
		.forward((actions) =>
			h.div.class("kit-row").attrs({ "aria-labelledby": id, role: "group" }).children(h.p.attr("id", id).children(name), actions),
		);
}
