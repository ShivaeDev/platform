import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { handCrashOn } from "#adapters/handCrashOn.ts";
import type { FailureView } from "#ui/failureView.ts";
import { guarded } from "#ui/guarded.ts";
import type { Page } from "#ui/pages.ts";

export type AnyPages = Readonly<Record<string, Page<unknown>>>;

export function shownPage(pages: AnyPages, failure: FailureView) {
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
	const Props = Schema.Struct({ as: Schema.String, page: Schema.String, route: Schema.Any });
	return guarded("GuardedPage", Props, failure, (h, { as, page, route }, guard) =>
		Plain(h, { ...guard, key: `${page} ${guard.key}`, props: { as, route } }),
	);
}
