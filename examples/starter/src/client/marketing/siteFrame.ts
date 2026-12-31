import { frame } from "@shivaedev/client/ui/frame.ts";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { ThemePicker } from "#client/ThemePicker.ts";

export const siteFrame = frame((h, page, { title }) =>
	h.div
		.class("mx-auto max-w-3xl space-y-8 px-4 py-12")
		.children(
			h.header
				.class("flex flex-wrap items-center justify-between gap-4")
				.children(
					h.nav
						.class("flex gap-4")
						.attr("aria-label", "Site")
						.children(
							pageLink(h, AppRoute.LandingPage).class("underline").children("Home"),
							pageLink(h, AppRoute.AboutPage).class("underline").children("About"),
						),
					h.div
						.class("flex flex-wrap items-center gap-4")
						.children(
							pageLink(h, AppRoute.SignIn).class("underline").children("Sign in"),
							pageLink(h, AppRoute.SignUp).class("underline").children("Create account"),
						),
				),
			h.main.class("space-y-4").children(h.h1.class("text-3xl font-semibold").children(title), page),
			h.footer.class("w-40").children(ThemePicker(h, {})),
		),
);
