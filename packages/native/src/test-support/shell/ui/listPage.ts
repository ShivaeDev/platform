import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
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
] as const;

export function listPage(notes: ContractClient<typeof Notes>) {
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "ListPage",
		reads: { titles: { provider: live(notes.list), select: () => undefined } },
	}).make({
		init: () => null,
		update: {
			Answered: ($) => $.model,
			Left: ($) => $.run(SignOut.make().pipe(Command.match({ onFailure: () => Message.Answered(), onSuccess: () => Message.Answered() }))),
		},
		view: (h) =>
			h.main(
				h.h1("Your notes"),
				h.ul.children(...Option.getOrElse(AsyncResult.value(h.reads.titles), () => []).map((title) => h.li.key(title).children(title))),
				...DIALOGS.map((props) => OwnDialog(h, { key: props.button, props })),
				DialogWithMenu(h, {}),
				BrowserDialog(h, {}),
				h.button.attr("type", "button").on("click", Message.Left()).children("Sign out"),
				h.a.attr("href", ShellRoute.Settings.href()).children("Settings"),
			),
	});
}
