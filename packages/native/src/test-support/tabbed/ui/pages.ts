import { Schema } from "effect";
import { Route } from "effect/ui";
import type { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { TabBar } from "@shivaedev/kit/TabBar.ts";

const Section = Schema.Literals(["matches", "add"]);

export const DiaryRoute = Route.union({
	Body: Route.make("/body"),
	List: Route.make("/lists/:id", { params: { id: Schema.String }, search: { tab: Schema.optional(Section) } }),
	Missing: Route.make("/*"),
	Settings: Route.make("/settings"),
	SignIn: Route.make("/sign-in"),
	Today: Route.make("/"),
	Weight: Route.make("/body/weight", { search: { unit: Schema.optional(Schema.String) } }),
});

function DayIcon<M>(h: Html.H<M>) {
	return h.svg.attrs({ "aria-hidden": "true", viewBox: "0 0 24 24" }).children(h.circle.attrs({ cx: "12", cy: "12", r: "8" }));
}

function BodyIcon<M>(h: Html.H<M>) {
	return h.svg
		.attrs({ "aria-hidden": "true", viewBox: "0 0 24 24" })
		.children(h.ellipse.attrs({ cx: "12", cy: "5", rx: "9", ry: "3" }), h.path.attr("d", "M3 5v14a9 3 0 0 0 18 0V5"));
}

// Two tabs and, between them, a button that opens a sheet and leads nowhere, as in Marginalia.
export function DiaryTabs<M>(h: Html.H<M>, { chats, unread }: { readonly chats: boolean; readonly unread: number }) {
	return TabBar(h, "Sections")
		.class("phone-only")
		.children(
			pageLink(h, DiaryRoute.Today).children(DayIcon(h), "Today", unread > 0 && Badge(h, `${unread}`)),
			Dialog(h, "Log", { button: IconButton(h, "Log or ask", { icon: DayIcon }) }, (close) => Button(h, "Done").on("click", close)),
			pageLink(h, DiaryRoute.Body).children(BodyIcon(h), "Body", chats && Badge(h, "Something new", { variant: "dot" })),
		);
}

const TodayPage = page("/", {
	state: { chats: false, unread: 0 },
	title: "Today",
	view: (h, { chats, set, title, unread }) =>
		h.div(
			h.main(
				h.h1(title),
				Button(h, "Receive a message").on("click", set({ unread: unread + 1 })),
				Button(h, "Receive a hint").on("click", set({ chats: true })),
				h.a.attr("href", DiaryRoute.Settings.href()).children("Settings"),
				h.a.attr("href", DiaryRoute.List.href({ params: { id: "1" } })).children("A list"),
			),
			DiaryTabs(h, { chats, unread }),
		),
	who: "anybody",
});

// Tabs that change the page's search and add no step to go back to, as in Both.
const ListPage = page("/lists/:id", {
	params: { id: Schema.String },
	search: { tab: Schema.optional(Section) },
	title: "A list",
	view: (h, { goTo, params, search }) => {
		function tab(words: string, icon: typeof DayIcon, to?: typeof Section.Type) {
			return Button(h, words, { icon })
				.attr("aria-current", search.tab === to ? "page" : undefined)
				.on("click", goTo(DiaryRoute.List.href({ params, search: { tab: to } })));
		}
		return h.div(
			h.main(h.h1(search.tab ?? "rate")),
			TabBar(h, "List sections").children(
				tab("Swipe", DayIcon),
				tab("Matches", BodyIcon, "matches").children(Badge(h, "New matches", { variant: "dot" })),
				tab("Add", DayIcon, "add"),
			),
		);
	},
	who: "anybody",
});

function screen<const TPath extends "/body" | "/body/weight" | "/settings" | "/sign-in" | "/*">(path: TPath, title: string) {
	return page(path, {
		title,
		view: (h) => h.div(h.main(h.h1(title), h.a.attr("href", DiaryRoute.Weight.href()).children("Weight")), DiaryTabs(h, { chats: false, unread: 0 })),
		who: "anybody",
	});
}

export const diaryPages = {
	Body: screen("/body", "Body"),
	List: ListPage,
	Missing: screen("/*", "There is no page here"),
	Settings: screen("/settings", "Settings"),
	SignIn: screen("/sign-in", "Sign in"),
	Today: TodayPage,
	Weight: screen("/body/weight", "Weight"),
};
