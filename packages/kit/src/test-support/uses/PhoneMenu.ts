// The starter's Shell. A menu of pages that slides in on a phone and closes when somebody goes to one of them.
import type { Html } from "effect/ui/html";
import { MenuIcon } from "@shivaedev/icon/MenuIcon.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { ListLink } from "#ListLink.ts";

export function PhoneMenu<M>(h: Html.H<M>) {
	return h.header(
		Dialog(h, "Menu", { button: Button(h, "Menu", { icon: MenuIcon, variant: "outline" }), from: "left" }, (close) =>
			h.nav(ListLink(h, "Notes", { href: "/" }).on("click", close), ListLink(h, "Account", { href: "/account" }).on("click", close)),
		),
	);
}
