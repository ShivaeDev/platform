import { Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Dialog, ToastProvider } from "effect/ui/kit";
import type { NotesClient } from "#effectui/client.ts";
import { refused, sends, wordsOf } from "#effectui/platform.ts";
import { buttonClass } from "#effectui/ui.ts";
import { Note, NoteVersion } from "#modules/notes/model.ts";

const Message = UiSchema.TaggedEnum({ ClickedDelete: {}, Deleted: {}, Refused: { message: Schema.String }, ToggledDialog: { open: Schema.Boolean } });

export function noteDelete(notes: NotesClient) {
	class DeleteNote extends Command.Service<DeleteNote>()("notes/DeleteNote", { args: NoteVersion.fields, success: Message }) {
		static readonly layer = this.toLayer(
			sends(notes.delete, { onFailure: (error) => Message.Refused({ message: wordsOf(error) }), onSuccess: () => Message.Deleted() }),
		);
	}
	return Html.component({
		events: UiSchema.TaggedEnum({ Deleted: {} }),
		message: Message,
		model: Schema.Struct({ deleting: Schema.Boolean, open: Schema.Boolean }),
		name: "NoteDelete",
		props: Schema.Struct({ note: Schema.toType(Note.json), saving: Schema.Boolean }),
	})
		.make({
			init: () => ({ deleting: false, open: false }),
			update: {
				ClickedDelete: ($) =>
					$.model.deleting ? $.model : $.evolve({ deleting: true }).run(DeleteNote.make({ id: $.props.note.id, version: $.props.note.version })),
				Deleted: ($) => $.emit({ _tag: "Deleted" }),
				Refused: ($, { message }) => $.set({ deleting: false, open: false }).send(ToastProvider, refused(message)),
				ToggledDialog: ($, { open }) => $.evolve({ open }),
			},
			view: (h, { deleting, open }) => {
				const busy = deleting || h.props.saving;
				return Dialog(h, {
					onEmit: {
						RequestedClose: () => Message.ToggledDialog({ open: false }),
						RequestedOpen: () => Message.ToggledDialog({ open: true }),
						Settled: () => undefined,
					},
					props: { open },
					view: (dialog) =>
						h.div(
							dialog.trigger(h.button.class(buttonClass("outline")).disabled(busy)).children("Delete note"),
							dialog.portal(h.div)?.children(
								dialog.backdrop(h.div.class("fixed inset-0 isolate z-50 bg-black/80 backdrop-blur-xs")),
								dialog.popup(h.div.class(POPUP)).children(
									dialog.title(h.h2.class("text-sm font-medium")).children("Delete this note?"),
									dialog.description(h.p.class("text-xs/relaxed text-muted-foreground")).children("This cannot be undone."),
									h.div.class("flex justify-end gap-2").children(
										h.button
											.class(buttonClass("destructive"))
											.disabled(busy)
											.on("click", Message.ClickedDelete())
											.children(deleting ? "Deleting…" : "Delete"),
									),
								),
							),
						),
				});
			},
		})
		.pipe(Component.provide(DeleteNote.layer));
}

const POPUP =
	"fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-popover-foreground ring-1 ring-foreground/10 outline-none sm:max-w-sm";
