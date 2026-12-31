import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { atComputer } from "@shivaedev/client/ui/atComputer.ts";
import { Here } from "@shivaedev/client/ui/Here.ts";
import { Opening } from "@shivaedev/client/ui/Opening.ts";
import { MenuIcon } from "@shivaedev/icon/MenuIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { MainMenu } from "#client/MainMenu.ts";
import { ThemePicker } from "#client/ThemePicker.ts";

const Message = UiSchema.TaggedEnum({ Resized: { computer: Schema.Boolean } });

function phoneHeader<M>(h: Html.H<M>) {
	return h.header
		.class("bg-background sticky top-(--safe-top) z-10 mx-auto flex w-full max-w-2xl items-center px-4 py-3 sm:px-6")
		.children(
			Dialog(h, "Menu", { button: Button(h, "Menu", { icon: MenuIcon, variant: "outline" }), from: "left" }, () => [MainMenu(h), ThemePicker(h, {})]),
		);
}

export const Shell = Html.component({
	message: Message,
	model: Schema.Struct({ computer: Schema.Boolean }),
	name: "Shell",
	reads: { here: Here, opening: Opening },
	slots: ["page"],
}).make({
	init: () => ({ computer: false }),
	subscriptions: () => [atComputer((computer) => Message.Resized({ computer }))],
	update: (_, { computer }) => ({ computer }),
	view: (h, { computer }) => {
		// The admin area brings a menu of its own.
		const isAdmin = h.reads.here.path.startsWith("/admin");
		return h.div.children(
			h.reads.opening && h.div.class("bg-primary fixed inset-x-0 top-(--safe-top) z-20 h-0.5 motion-safe:animate-pulse"),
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
