import { Schema } from "effect";
import { memoize } from "effect/Function";
import { Html } from "effect/ui/html";
import { Here } from "#ui/Here.ts";

type IsCurrent = (route: never) => boolean;
const Current = Schema.declare((value): value is (route: unknown) => boolean => typeof value === "function");
const takesAnyRoute = Schema.is(Current);

const Way = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "PageLink",
	props: Schema.Struct({ current: Schema.UndefinedOr(Current), exact: Schema.Boolean, href: Schema.String }),
	reads: { here: Here },
	slots: ["current", "other"],
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { here } = h.reads;
		const { current, exact, href } = h.props;
		const isCurrent = (exact ? here.next.href === href : here.isAt(here.next.path, href)) || current?.(here.next.route) === true;
		return h.span.attr("style", "display:contents").children(here.opens(href, here.session) && (isCurrent ? h.slots.current : h.slots.other));
	},
});

export interface Linked<TArgs extends readonly unknown[]> {
	readonly href: (...to: TArgs) => string;
}

interface Marked {
	readonly current?: IsCurrent;
}

type With<TArgs extends readonly unknown[]> = TArgs extends readonly [infer TTo] ? [to: Marked & TTo] : [to?: Marked & NonNullable<TArgs[0]>];

interface AnyTo extends Marked {
	readonly search?: unknown;
}

// One view may link to a page twice, such as from its logo and from "Home". Each view draws with a helper of its own.
const linksIn = memoize<object, Map<string, number>>(() => new Map());

function keyFor(h: object, href: string) {
	const links = linksIn(h);
	const at = links.get(href) ?? 0;
	links.set(href, at + 1);
	return `${href} ${at}`;
}

function linkTo<M>(h: Html.H<M>, href: string, { current, exact }: { readonly current: IsCurrent | undefined; readonly exact: boolean }) {
	const props = { current: takesAnyRoute(current) ? current : undefined, exact, href };
	return h.a
		.attr("href", href)
		.forward((link) =>
			h.span
				.attr("style", "display:contents")
				.children(Way(h, { key: keyFor(h, href), props, slots: { current: link.attr("aria-current", "page"), other: link } })),
		);
}

// A link of a menu or a row of tabs: `aria-current` marks it where somebody is, and it is gone for whoever may not open its page. One that
// says what to show, such as a filter, is one of several to the page, and only what is shown marks it.
export function pageLink<M, TArgs extends readonly unknown[]>(h: Html.H<M>, page: Linked<TArgs>, ...given: With<TArgs>): ReturnType<typeof linkTo<M>>;
export function pageLink<M>(h: Html.H<M>, page: Linked<[to: object]>, { current, ...to }: AnyTo = {}) {
	return linkTo(h, page.href(to), { current, exact: to.search !== undefined });
}
