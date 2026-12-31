import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import { Actions } from "#Actions.ts";
import { Button } from "#Button.ts";
import { Confirm } from "#Confirm.ts";
import { Dialog } from "#Dialog.ts";
import { Field } from "#Field.ts";
import { Input } from "#Input.ts";
import { Menu } from "#Menu.ts";
import { Sheet } from "#Sheet.ts";
import { Tabs } from "#Tabs.ts";
import { Tooltip } from "#Tooltip.ts";

const Panel = Schema.Literals(["delete", "lists", "new", "none", "rename"]);
const Tab = Schema.Literals(["mine", "shared"]);
const Message = UiSchema.TaggedEnum({
	Closed: {},
	Deleted: {},
	Opened: { panel: Panel },
	Pinned: {},
	Saved: {},
	Selected: { tab: Tab },
	Typed: { title: Schema.String },
});

const Model = Schema.Struct({ busy: Schema.Boolean, open: Panel, pinned: Schema.Boolean, tab: Tab, title: Schema.String });
type Helper = Html.H<typeof Message.Type>;

function noteMenu(h: Helper, pinned: boolean) {
	return Menu(h, {
		button: Tooltip(h, { button: Button(h).children("More"), words: "Rename, pin or delete" }),
		sections: [
			{
				heading: "This note",
				items: [
					{ label: "Rename", onPick: Message.Opened({ panel: "rename" }) },
					{ checked: pinned, label: "Pinned", onPick: Message.Pinned() },
					{ href: "/help", label: "Help" },
				],
			},
			{ items: [{ destructive: true, icon: TrashIcon, label: "Delete", onPick: Message.Opened({ panel: "delete" }) }] },
		],
	});
}

function panels(h: Helper, { busy, open, title }: typeof Model.Type) {
	const onClose = Message.Closed();
	const field = Field(h, {
		control: Input(h)
			.value(title)
			.on("input", ({ value }) => Message.Typed({ title: value })),
		label: "Title",
		name: "title",
	});
	const actions = Actions(h).children(Button(h).on("click", Message.Saved()).children("Save"));
	return [
		Dialog(h, {
			busy,
			children: () => [field, actions],
			description: "Everybody sees it",
			key: "rename",
			onClose,
			open: open === "rename",
			title: "Rename the note",
		}),
		Sheet(h, { children: () => [field, actions], key: "new", onClose, open: open === "new", title: "New note" }),
		Sheet(h, {
			children: () => [h.a.attr("href", "/work").children("Work")],
			from: "left",
			key: "lists",
			onClose,
			open: open === "lists",
			title: "Every list",
		}),
		Confirm(h, {
			confirm: "Delete it",
			description: "Nobody can bring it back",
			destructive: true,
			key: "delete",
			onCancel: onClose,
			onConfirm: Message.Deleted(),
			open: open === "delete",
			title: "Delete the note?",
		}),
	];
}

export const NotesPage = Html.component({ message: Message, model: Model, name: "NotesPage" }).make({
	init: () => ({ busy: false, open: "none", pinned: false, tab: "mine", title: "Milk" }),
	update: {
		Closed: ($) => $.evolve({ open: "none" }),
		Deleted: ($) => $.evolve({ open: "none", title: "" }),
		Opened: ($, { panel }) => $.evolve({ open: panel }),
		Pinned: ($) => $.evolve({ pinned: !$.model.pinned }),
		Saved: ($) => $.evolve({ busy: true }),
		Selected: ($, { tab }) => $.evolve({ tab }),
		Typed: ($, { title }) => $.evolve({ title }),
	},
	view: (h, model) =>
		h.main(
			h.h1(model.title === "" ? "No note" : model.title),
			Button(h)
				.on("click", Message.Opened({ panel: "new" }))
				.children("New"),
			Button(h)
				.on("click", Message.Opened({ panel: "lists" }))
				.children("Lists"),
			noteMenu(h, model.pinned),
			Tooltip(h, {
				button: Button(h).attr("aria-disabled", "true").on("click", Message.Deleted()).children("Share"),
				key: "share",
				words: [h.b("Not yet"), h.p("Save the note first")],
			}),
			Tabs(h, {
				label: "Whose notes",
				onSelect: (tab) => Message.Selected({ tab }),
				tabs: [
					{ children: () => [h.p("Only yours")], label: "Mine", value: "mine" },
					{ children: () => [h.p("From others")], label: "Shared", value: "shared" },
				],
				value: model.tab,
			}),
			panels(h, model),
		),
});
