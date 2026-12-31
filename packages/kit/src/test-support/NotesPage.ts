import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Button } from "#Button.ts";
import { ButtonLink } from "#ButtonLink.ts";
import { Checkbox } from "#Checkbox.ts";
import { Dialog } from "#Dialog.ts";
import { Input } from "#Input.ts";
import { Menu } from "#Menu.ts";
import { Row } from "#Row.ts";

const Message = UiSchema.TaggedEnum({
	Deleted: {},
	Pinned: {},
	Saved: {},
	Typed: { title: Schema.String },
});

const Model = Schema.Struct({ busy: Schema.Boolean, pinned: Schema.Boolean, title: Schema.String });
type Helper = Html.H<typeof Message.Type>;

function noteMenu(h: Helper, { busy, pinned, title }: typeof Model.Type) {
	return Menu(h, { button: Button(h, "More") }, [
		Dialog(h, "Rename the note", { button: Button(h, "Rename"), description: "Everybody sees it" }, () => fields(h, title, busy)),
		Checkbox(h, "Pinned").checked(pinned).on("change", Message.Pinned()),
		ButtonLink(h, "Help", { href: "/help" }),
		h.hr,
		Button(h, "Delete", {
			asks: { confirm: "Delete it", description: "Nobody can bring it back", title: "Delete the note?" },
			icon: TrashIcon,
			variant: "destructive",
		}).on("click", Message.Deleted()),
	]);
}

function fields(h: Helper, title: string, busy = false) {
	return [
		Input(h, "Title")
			.value(title)
			.on("input", ({ value }) => Message.Typed({ title: value })),
		Row(h).children(
			Button(h, "Save")
				.attr("aria-busy", busy ? "true" : undefined)
				.on("click", Message.Saved()),
		),
	];
}

export const NotesPage = Html.component({ message: Message, model: Model, name: "NotesPage" }).make({
	init: () => ({ busy: false, pinned: false, title: "Milk" }),
	update: {
		Deleted: ($) => $.evolve({ title: "" }),
		Pinned: ($) => $.evolve({ pinned: !$.model.pinned }),
		Saved: ($) => $.evolve({ busy: true }),
		Typed: ($, { title }) => $.evolve({ title }),
	},
	view: (h, model) =>
		h.main(
			h.h1(model.title === "" ? "No note" : model.title),
			Dialog(h, "New note", { button: Button(h, "New") }, () => fields(h, model.title)),
			Dialog(h, "Every list", { button: Button(h, "Lists"), from: "left" }, (_close, closeAnd) =>
				Button(h, "Work").on("click", closeAnd(Message.Typed({ title: "Work" }))),
			),
			noteMenu(h, model),
			Button(h, "Share", { disabled: "Save the note first" }).on("click", Message.Deleted()),
		),
});
