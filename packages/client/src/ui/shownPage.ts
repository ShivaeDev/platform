import { Schema } from "effect";
import { Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { handCrashOn } from "#adapters/handCrashOn.ts";
import { guarded } from "#ui/guarded.ts";
import { Here } from "#ui/Here.ts";
import type { LookOfReads } from "#ui/look.ts";
import { missingOf } from "#ui/missingOf.ts";
import type { Page } from "#ui/pages.ts";
import { pageTitle } from "#ui/pageTitle.ts";
import { StandsAt } from "#ui/StandsAt.ts";
import { wholePage } from "#ui/wholePage.ts";

export type AnyPages = Readonly<Record<string, Page<unknown>>>;

// The name of the page it is, what tells it from another of the same name, and the route it reads. One that is `gone` has words of its own.
export const PageShown = Schema.Struct({
	as: Schema.String,
	gone: Schema.optional(Schema.Boolean),
	href: Schema.String,
	page: Schema.String,
	path: Schema.String,
	route: Schema.Any,
});
export type ShownProps = typeof PageShown.Type;

const Renamed = UiSchema.TaggedEnum({ Asked: {} });

const frames = new WeakMap<object, number>();
let numbered = 0;

function numberOf(frame: object = shownPage) {
	const known = frames.get(frame);
	if (known !== undefined) {
		return known;
	}
	numbered += 1;
	frames.set(frame, numbered);
	return numbered;
}

export function shownPage(pages: AnyPages, look: LookOfReads) {
	const Drawn = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "Page",
		props: Schema.Struct({ as: Schema.String, href: Schema.String, route: Schema.Any }),
		reads: { here: Here },
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const page = wholePage(pages[h.props.as]);
			const { href, route } = h.props;
			const { session } = h.reads.here;
			return handCrashOn(page?.view?.(h, route, { framed: (page.frame ?? page.around) !== undefined, href, session }) ?? h.div);
		},
	});
	const Plain = Component.provide(Drawn, [{ props: ({ href }) => ({ href }), provider: StandsAt }]);
	function gone(h: Html.H<never>, page: Page<unknown> | undefined, route: unknown) {
		const whole = (page?.frame ?? page?.around) === undefined;
		const missing = missingOf(page, route);
		return (
			missing && look.failure(h, { heading: whole ? missing.title : undefined, message: missing.message, retrying: false, retryLabel: "", whole })
		);
	}
	const Gone = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "MissingThing",
		props: Schema.Struct({ as: Schema.String, route: Schema.Any }),
	}).make({
		head: ({ props }) => [Head.title(missingOf(wholePage(pages[props.as]), props.route)?.title ?? "")],
		init: () => null,
		update: ($) => $.model,
		view: (h) => h.div.attr("style", "display:contents").children(gone(h, wholePage(pages[h.props.as]), h.props.route)),
	});
	const Guarded = guarded("GuardedPage", PageShown, look, (h, { as, gone: isGone, href, page, route }, guard) => {
		const placed = { ...guard, key: `${page} ${guard.key}` };
		return isGone === true ? Gone(h, { ...placed, props: { as, route } }) : Plain(h, { ...placed, props: { as, href, route } });
	});
	const Framed = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "FramedPage",
		props: Schema.Struct({ ...PageShown.fields, title: Schema.String }),
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const { title, ...props } = h.props;
			const page = wholePage(pages[props.as]);
			const shown = Guarded(h, { props });
			const framed = page?.frame?.(h, shown, props.route, title);
			const inside =
				framed === undefined
					? shown
					: h.div
							.key(`frame ${numberOf(page?.frame)}`)
							.attr("style", "display:contents")
							.children(framed);
			return page?.around?.(h, inside, props.route, title) ?? inside;
		},
	});
	const Title = pageTitle(pages);
	const Named = Html.component({
		message: Renamed,
		model: Schema.String,
		name: "NamedPage",
		props: PageShown,
		reads: { title: { provider: Title, select: (_: unknown, props: ShownProps) => props } },
	}).make({
		init: () => "",
		// What the last answers had named the page is still in `reads` here, and stands until the next ones are there.
		onPropsChange: () => Renamed.Asked(),
		update: ($) => $.reads.title || $.model,
		view: (h, before) => handCrashOn(Framed(h, { props: { ...h.props, title: h.reads.title || before } })),
	});
	return { Page: guarded("GuardedWhole", PageShown, look, (h, props, guard) => Named(h, { ...guard, props })), Title };
}
