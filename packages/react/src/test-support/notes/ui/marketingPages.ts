import { Schema } from "effect";
import { Head } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import { NotesRoute } from "#test/notes/ui/Route.ts";

export const Welcome = Html.component({ message: Schema.Never, model: Schema.Null, name: "Welcome" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) =>
		h.main(h.h1("Notes for everybody"), h.p("Write it down before you forget it."), h.a.attr("href", NotesRoute.About.href()).children("About us")),
});

export const AboutPage = Html.component({ message: Schema.Never, model: Schema.Null, name: "AboutPage" }).make({
	head: () => [Head.title("About Notes"), HtmlHead.meta({ content: "Who makes Notes", name: "description" })],
	init: () => null,
	update: ($) => $.model,
	view: (h) =>
		h.main(
			h.h1("About us"),
			h.a.attr("href", NotesRoute.List.href()).children("Home"),
			h.a.attr("href", NotesRoute.Figures.href()).children("Our figures"),
		),
});
