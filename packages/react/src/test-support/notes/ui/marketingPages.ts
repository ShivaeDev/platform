import { page } from "@shivaedev/client/ui/page.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

export const WelcomePage = page("/", {
	prerendered: true,
	title: "Notes",
	view: (h) =>
		h.main(h.h1("Notes for everybody"), h.p("Write it down before you forget it."), h.a.attr("href", NotesRoute.About.href()).children("About us")),
	who: "anybody",
});

export const AboutPage = page("/about", {
	description: "Who makes Notes",
	prerendered: true,
	title: "About Notes",
	view: (h) =>
		h.main(
			h.h1("About us"),
			h.a.attr("href", NotesRoute.List.href()).children("Home"),
			h.a.attr("href", NotesRoute.Figures.href()).children("Our figures"),
		),
	who: "anybody",
});
