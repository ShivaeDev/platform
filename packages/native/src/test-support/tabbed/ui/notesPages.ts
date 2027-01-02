import { Route } from "effect/ui";
import type { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { TabBar } from "@shivaedev/kit/TabBar.ts";
import { BrowserDialog } from "#test/shell/ui/BrowserDialog.ts";
import { DialogWithMenu } from "#test/shell/ui/DialogWithMenu.ts";
import { OwnDialog } from "#test/shell/ui/OwnDialog.ts";
import { FadingDialog } from "#test/tabbed/ui/FadingDialog.ts";
import { NewTag } from "#test/tabbed/ui/NewTag.ts";

export const NotesRoute = Route.union({
	Archive: Route.make("/archive"),
	Draft: Route.make("/draft"),
	List: Route.make("/"),
	Missing: Route.make("/*"),
	Note: Route.make("/note"),
	Tags: Route.make("/tags"),
});

function NoteIcon<M>(h: Html.H<M>) {
	return h.svg
		.attrs({ "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": "2", viewBox: "0 0 24 24" })
		.children(h.rect.attrs({ height: "16", width: "16", x: "4", y: "4" }), h.path.attr("d", "M8 9h8"));
}

function TagIcon<M>(h: Html.H<M>) {
	return h.svg.attrs({ "aria-hidden": "true", viewBox: "0 0 24 24" }).children(h.circle.attrs({ cx: "12", cy: "12", r: "8" }));
}

function NotesTabs<M>(h: Html.H<M>, { tagged = false, unread = 0 }: { readonly tagged?: boolean; readonly unread?: number } = {}) {
	return TabBar(h, "Sections").children(
		pageLink(h, NotesRoute.List).children(NoteIcon(h), "Notes", unread > 0 && Badge(h, `${unread}`)),
		pageLink(h, NotesRoute.Tags).children(TagIcon(h), "Tags & lists", tagged && Badge(h, "Something new", { variant: "dot" })),
	);
}

function to<M>(h: Html.H<M>, { href }: { readonly href: () => string }, words: string) {
	return h.a.attr("href", href()).children(words);
}

const List = page("/", {
	state: { slid: false, tagged: false, unread: 0 },
	title: "Your notes",
	view: (h, { set, slid, tagged, title, unread }) =>
		h.main(
			h.h1(title),
			to(h, NotesRoute.Note, "Buy milk"),
			to(h, NotesRoute.Tags, "All tags"),
			to(h, NotesRoute.Draft, "New note"),
			to(h, NotesRoute.Archive, "Old notes"),
			h.button.on("click", set({ unread: unread + 1 })).children("Receive a note"),
			h.button.on("click", set({ tagged: true })).children("Receive a tag"),
			h.button.on("click", set({ tagged: false, unread: 0 })).children("Read all"),
			h.button.on("click", set({ slid: !slid })).children("Slide"),
			h.label("Search ", h.input.attr("type", "text")),
			OwnDialog(h, { key: "Rename", props: { button: "Rename", label: "Rename the list", role: "dialog" } }),
			OwnDialog(h, { key: "Menu", props: { button: "Menu", closed: "inert", label: "Every list", role: "dialog" } }),
			FadingDialog(h, {}),
			DialogWithMenu(h, {}),
			BrowserDialog(h, {}),
			NotesTabs(h, { tagged, unread }),
			// A screen that moves in over the one the person leaves, which stays in the page until it has moved out.
			slid
				&& h.section(
					TabBar(h, "Sections of the next screen").children(
						h.a.attrs({ "aria-current": "page", href: NotesRoute.Tags.href() }).children("Tags & lists"),
					),
				),
		),
	who: "anybody",
});

// An icon that comes after its tab.
const Archive = page("/archive", {
	state: { loaded: false },
	title: "Old notes",
	view: (h, { loaded, set, title }) =>
		h.main(
			h.h1(title),
			h.button.on("click", set({ loaded: true })).children("Load the icon"),
			TabBar(h, "Sections").children(
				pageLink(h, NotesRoute.Archive).children(loaded && h.svg.attr("viewBox", "0 0 24 24").children(h.path.attr("d", "M4 4h16")), "Archive"),
			),
		),
	who: "anybody",
});

export const notesPages = {
	Archive,
	Draft: page("/draft", { title: "New note", view: (h, { title }) => h.main(h.h1(title), to(h, NotesRoute.Note, "Save")), who: "anybody" }),
	List,
	Missing: page("/*", { title: "There is no page here", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
	Note: page("/note", {
		title: "Buy milk",
		view: (h, { title }) => h.main(h.h1(title), to(h, NotesRoute.Draft, "Edit"), NotesTabs(h)),
		who: "anybody",
	}),
	Tags: page("/tags", { title: "Your tags", view: (h, { title }) => h.main(h.h1(title), NewTag(h, {}), NotesTabs(h)), who: "anybody" }),
};
