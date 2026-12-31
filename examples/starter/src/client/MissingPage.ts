import { page } from "@shivaedev/client/ui/page.ts";
import { ButtonLink } from "@shivaedev/kit/ButtonLink.ts";
import { AppRoute } from "#client/AppRoute.ts";

export const MissingPage = page("/*", {
	title: "Page not found",
	view: (h, { title }) =>
		h.main
			.class("mx-auto w-full max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-12")
			.children(
				h.h1.class("text-3xl font-semibold tracking-tight").children(title),
				h.p.class("text-muted-foreground").children("It may have moved, or you may not open it."),
				ButtonLink(h, "Go to the start", { href: AppRoute.HomePage.href(), variant: "outline" }),
			),
	who: "anybody",
});
