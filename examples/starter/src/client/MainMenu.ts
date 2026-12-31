import type { Html } from "effect/ui/html";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";
import { SignOut } from "@shivaedev/client/ui/SignOut.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { AppRoute } from "#client/AppRoute.ts";

const LINK = "computer:py-2 p-3 hover:underline aria-[current]:font-semibold";

export function MainMenu<M>(h: Html.H<M>) {
	return h.nav
		.class("flex flex-col gap-1 text-sm")
		.attr("aria-label", "Main")
		.children(
			pageLink(h, AppRoute.HomePage).class(LINK).children("Home"),
			pageLink(h, AppRoute.NotesPage).class(LINK).children("Notes"),
			pageLink(h, AppRoute.AdminPage).class(LINK).children("Administration"),
			pageLink(h, AppRoute.AccountPage).class(LINK).children("Your account"),
			Button(h, "Sign out", { runs: SignOut.make(), variant: "outline" }),
		);
}
