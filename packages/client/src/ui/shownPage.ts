import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { handCrashOn } from "#adapters/handCrashOn.ts";
import { guarded } from "#ui/guarded.ts";
import type { LookOfReads } from "#ui/look.ts";
import type { Page } from "#ui/pages.ts";

export type AnyPages = Readonly<Record<string, Page<unknown>>>;

// The name of the page it is, what tells it from another of the same name, and the route it reads.
export const PageShown = Schema.Struct({ as: Schema.String, page: Schema.String, route: Schema.Any });
export type ShownProps = typeof PageShown.Type;

export function shownPage(pages: AnyPages, look: LookOfReads) {
	const Plain = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "Page",
		props: Schema.Struct({ as: Schema.String, route: Schema.Any }),
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => handCrashOn(pages[h.props.as]?.view(h, h.props.route) ?? h.div),
	});
	const Guarded = guarded("GuardedPage", PageShown, look, (h, { as, page, route }, guard) =>
		Plain(h, { ...guard, key: `${page} ${guard.key}`, props: { as, route } }),
	);
	return Html.component({ message: Schema.Never, model: Schema.Null, name: "FramedPage", props: PageShown }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const shown = Guarded(h, { props: h.props });
			return pages[h.props.as]?.frame?.(h, shown) ?? shown;
		},
	});
}
