import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Suggesting } from "#suggesting/Suggesting.ts";
import type { Suggests } from "#suggesting/Suggests.ts";

export function withSuggests<M, B extends View.PartTarget<"input" | "textarea"> & View.Content<M>>(
	h: Html.H<M>,
	box: B,
	id: string,
	{ looks, suggests }: { readonly looks: string; readonly suggests: Suggests },
) {
	return Suggesting(h, {
		key: id,
		props: { id, suggests },
		view: ({ box: bound, list, offer, offers, said, written }) =>
			h.div
				.class("kit-suggests")
				.children(
					bound(box),
					h.p.class("kit-hidden").attr("role", "status").children(said),
					offers.length > 0
						&& h.div
							.class(`${looks} kit-suggests-written`)
							.attrs({ "aria-hidden": "true", style: written.style })
							.children(written.before, h.span.id(written.id)),
					offers.length > 0
						&& list(h.div.class("kit-search-list")).children(
							offers.map(({ label, more }, at) =>
								offer(h.div.class("kit-search-item").key(`${at}`), at).children(
									h.span.class("kit-list-words").children(h.span(label), more !== "" && h.span.class("kit-list-value").children(more)),
								),
							),
						),
				),
	});
}
