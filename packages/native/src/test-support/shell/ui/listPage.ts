import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { SignOut } from "@shivaedev/client/ui/SignOut.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Notes } from "#test/shell/notes.ts";
import { BrowserDialog } from "#test/shell/ui/BrowserDialog.ts";
import { DialogWithMenu } from "#test/shell/ui/DialogWithMenu.ts";
import { OwnDialog } from "#test/shell/ui/OwnDialog.ts";
import { ShellRoute } from "#test/shell/ui/Route.ts";

const Message = UiSchema.TaggedEnum({ Answered: {}, Left: {} });

const DIALOGS = [
	{ button: "Delete all", label: "Delete every note?", role: "alertdialog" },
	{ button: "Rename", label: "Rename the list", role: "dialog" },
	{ button: "Sort", closed: "display", label: "Sort the notes", role: "dialog" },
	{ button: "Filter", closed: "opacity", label: "Filter the notes", role: "dialog" },
	{ button: "Print", closed: "visibility", label: "Print the notes", role: "dialog" },
	{ button: "Menu", closed: "inert", label: "Every list", role: "dialog" },
	{ button: "Upgrade", ignoresEscape: true, label: "Upgrade to go on", role: "dialog" },
	{ button: "Archive", label: "The note is archived", leavesPageUsable: true, role: "alertdialog" },
] as const;

const LeaveButton = Html.component({ message: Message, model: Schema.Null, name: "LeaveButton" }).make({
	init: () => null,
	update: {
		Answered: ($) => $.model,
		Left: ($) => $.run(SignOut.make().pipe(Command.match({ onFailure: () => Message.Answered(), onSuccess: () => Message.Answered() }))),
	},
	view: (h) => h.button.attr("type", "button").on("click", Message.Left()).children("Sign out"),
});

export function listPage(notes: ContractClient<typeof Notes>) {
	return page("/", {
		queries: () => ({ titles: notes.list.query() }),
		title: "Your notes",
		view: (h, { title, titles }) =>
			h.main(
				h.h1(title),
				h.ul.children(...titles.map((each) => h.li.key(each).children(each))),
				...DIALOGS.map((props) => OwnDialog(h, { key: props.button, props })),
				DialogWithMenu(h, {}),
				BrowserDialog(h, {}),
				LeaveButton(h, {}),
				h.a.attr("href", ShellRoute.Settings.href()).children("Settings"),
			),
		who: "signedIn",
	});
}
