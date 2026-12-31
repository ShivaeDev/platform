import { Schema } from "effect";
import { Component, Head, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { Here } from "@shivaedev/client/ui/Here.ts";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";

const MenuLink = Html.ref("AdminMenu.link", "a");
const Message = UiSchema.TaggedEnum({ Opened: {} });

export interface AdminLink {
	readonly path: string;
	readonly title: string;
}

const LINK =
	"hover:text-foreground lg:hover:bg-muted flex min-h-11 items-center border-b-2 text-sm whitespace-nowrap lg:min-h-9 lg:rounded-md lg:border-b-0 lg:px-3";
const OPEN = "text-foreground border-primary font-medium lg:bg-muted lg:forced-colors:underline";
const CLOSED = "text-muted-foreground border-transparent forced-colors:border-[Canvas]";
const BACK = "text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm";

// On a phone the menu is one row that scrolls sideways, so the page that is open could be outside of it. Its end
// fades, because the last name that fits would look like the last one.
function showsOpenPage(path: string) {
	return HtmlCommand.scrollIntoView(MenuLink.at(path), () => Component.noop, { block: "nearest", inline: "center" });
}

function backLink<M>(h: Html.H<M>, href: string, words: string) {
	return h.a.class(BACK).attr("href", href).children(h.span.attr("aria-hidden", "true").children("←"), words);
}

function menuOf<M>(h: Html.H<M>, links: readonly AdminLink[], open: string, isRow: boolean) {
	const here = isRow ? "true" : "page";
	const entries = links.map(({ path, title }) => {
		const isOpen = path === open;
		return h.li.key(path).children(
			h.a
				.ref(MenuLink.at(path))
				.class(`${LINK} ${isOpen ? OPEN : CLOSED}`)
				.attrs({ "aria-current": isOpen ? here : undefined, href: path })
				.children(title),
		);
	});
	return h.nav
		.class("-mx-4 overflow-x-auto pr-10 pl-4 max-lg:[mask-image:linear-gradient(to_left,transparent,#000_2.5rem)] lg:mx-0 lg:mt-3 lg:px-0")
		.attr("aria-label", "Administration")
		.children(h.ul.class("flex w-max gap-5 lg:w-auto lg:flex-col lg:gap-1").children(...entries));
}

function headingOf<M>(h: Html.H<M>, { below, path, title }: { readonly below: string | null; readonly path: string; readonly title: string }) {
	return h.header(
		below !== null && backLink(h, path, below).class("mb-2 min-h-8"),
		title !== "" && h.h1.class("text-2xl font-semibold tracking-tight sm:text-3xl").children(title),
	);
}

export function adminFrame({ menu }: { readonly menu: (session: PermissionSession | null) => readonly AdminLink[] }) {
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "AdminFrame",
		props: Schema.Struct({ below: Schema.NullOr(Schema.String), path: Schema.String, title: Schema.String }),
		reads: { here: Here },
		slots: ["page"],
	}).make({
		head: ($) => ($.props.title === "" ? [] : [Head.title($.props.title)]),
		init: ($) => $.set(null).run(showsOpenPage($.props.path)),
		onPropsChange: (now, before) => (now.path === before.path ? undefined : Message.Opened()),
		update: { Opened: ($) => $.run(showsOpenPage($.props.path)) },
		view: (h) => {
			const { below, path, title } = h.props;
			const links = menu(h.reads.here.session);
			// Whoever may open a row but not the list it is from has no way back to that list.
			const back = links.some((link) => link.path === path) ? below : null;
			return h.div
				.class("mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] content-start lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12 lg:px-8")
				.children(
					h.aside
						.class("border-b px-4 pt-3 lg:sticky lg:top-0 lg:self-start lg:border-b-0 lg:px-0 lg:pt-8")
						.children(backLink(h, "/", "Back to the app").class("min-h-10"), menuOf(h, links, path, below !== null)),
					h.main
						.class("flex min-w-0 flex-col gap-6 px-4 wrap-break-word [--kit-beside:start] [--table-on:var(--background)] pt-6 pb-12 lg:px-0 lg:pt-8")
						.children(headingOf(h, { below: back, path, title }), h.slots.page),
				);
		},
	});
}
