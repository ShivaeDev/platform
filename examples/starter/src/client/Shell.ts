import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { AtComputer } from "@shivaedev/client/ui/AtComputer.ts";
import { Here } from "@shivaedev/client/ui/Here.ts";
import { Opening } from "@shivaedev/client/ui/Opening.ts";
import { MenuIcon } from "@shivaedev/icon/MenuIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { MainMenu } from "#client/MainMenu.ts";
import { ThemePicker } from "#client/ThemePicker.ts";

function phoneHeader<M>(h: Html.H<M>) {
	return h.header
		.class("bg-background sticky top-(--safe-top) z-10 mx-auto flex w-full max-w-2xl items-center px-4 py-3 sm:px-6")
		.children(
			Dialog(h, "Menu", { button: Button(h, "Menu", { icon: MenuIcon, variant: "outline" }), from: "left" }, () => [MainMenu(h), ThemePicker(h, {})]),
		);
}

export const Shell = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Shell",
	reads: { computer: AtComputer, here: Here, opening: Opening },
	slots: ["page"],
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => {
		const { computer, here, opening } = h.reads;
		// The admin area brings a menu of its own.
		const isAdmin = here.path.startsWith("/admin");
		return h.div.children(
			opening && h.div.class("bg-primary fixed inset-x-0 top-(--safe-top) z-20 h-0.5 motion-safe:animate-pulse"),
			!(computer || isAdmin) && phoneHeader(h),
			computer
				&& !isAdmin
				&& h.aside
					.class("fixed inset-y-0 left-0 flex w-56 flex-col justify-between overflow-y-auto border-r p-3")
					.children(MainMenu(h), ThemePicker(h, {})),
			// What stands before it comes and goes, and the page has to stay the same one.
			h.div
				.key("page")
				.class(computer && !isAdmin && "pl-56")
				.children(h.slots.page),
		);
	},
});
