import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { Session } from "@shivaedev/client/ui/Session.ts";
import type { AdminArea } from "#client/ui/adminArea.ts";

// The home lists the pages of the area that somebody may open, as an app's own menu would to link to them.
export function homePage(menu: AdminArea<unknown>["menu"]) {
	return Html.component({ message: Schema.Never, model: Schema.Null, name: "Home", reads: { session: Session } }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const pages = menu(h.reads.session);
			return h.div(
				h.h1(pages.length === 0 ? "Home without admin" : "Home with admin"),
				h.ul.attr("aria-label", "Admin pages").children(...pages.map(({ path, title }) => h.li.key(path).children(`${title} at ${path}`))),
			);
		},
	});
}
