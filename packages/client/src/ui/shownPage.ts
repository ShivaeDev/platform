import { Schema } from "effect";
import { Html } from "effect/ui/html";
import type { Page } from "#ui/pages.ts";

export type AnyPages = Readonly<Record<string, Page<unknown>>>;

export function shownPage(pages: AnyPages) {
	return Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "Page",
		props: Schema.Struct({ as: Schema.String, route: Schema.Any }),
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => pages[h.props.as]?.view(h, h.props.route) ?? h.div,
	});
}
