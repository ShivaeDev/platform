import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, Head, Router, UiSchema, Validation } from "effect/ui";
import { Html } from "effect/ui/html";
import { Dialog, ToastProvider } from "effect/ui/kit";
import type { NotesClient } from "#effectui/client.ts";
import { live, refused, rulesOf, sends, settled, wordsOf } from "#effectui/platform.ts";
import { noteEdit as shortNoteEdit } from "#effectui/NoteEdit.ts";
import { AppRoute } from "#effectui/routes.ts";
import { buttonClass, page, textField } from "#effectui/ui.ts";
import { isNotFound } from "@shivaedev/errors/taxonomy.ts";
import { Note, NoteEdit, NoteVersion } from "#modules/notes/model.ts";

const EditForm = Validation.make({ title: rulesOf(Note.fields.title) });
const Navigation = Router.navigable(AppRoute);

export const EditMessage = UiSchema.TaggedEnum({
	ChangedTitle: { value: Schema.String },
	ClickedDelete: {},
	ClickedRefresh: {},
	Deleted: {},
	Failed: { message: Schema.String },
	ReceivedNote: {},
	Saved: { note: Schema.toType(Note.json) },
	SubmittedForm: {},
	ToggledDialog: { open: Schema.Boolean },
});

export function noteEdit(notes: NotesClient, refresh: (id: number) => ReturnType<ReturnType<typeof noteQuery>["refresh"]>) {
	const failure = (error: unknown) => EditMessage.Failed({ message: wordsOf(error) });
	class SaveNote extends Command.Service<SaveNote>()("notes/SaveNote", { args: NoteEdit.fields, success: EditMessage }) {
		static readonly layer = this.toLayer(sends(notes.update, { onFailure: failure, onSuccess: (note) => EditMessage.Saved({ note }) }));
	}
	class DeleteNote extends Command.Service<DeleteNote>()("notes/DeleteNote", { args: NoteVersion.fields, success: EditMessage }) {
		static readonly layer = this.toLayer(sends(notes.delete, { onFailure: failure, onSuccess: () => EditMessage.Deleted() }));
	}
	const NoteEditor = Html.component({
		message: EditMessage,
		// `refused` is the notice on show, which the next save takes back.
		model: Schema.Struct({
			refused: Schema.NullOr(Schema.String),
			base: Schema.toType(Note.json),
			confirming: Schema.Boolean,
			form: EditForm.State,
			writing: Schema.Boolean,
		}),
		name: "NoteEdit",
		props: Schema.Struct({ note: Schema.toType(Note.json), refreshing: Schema.Boolean }),
	}).make({
		init: ($) => ({ refused: null, base: $.props.note, confirming: false, form: EditForm.init({ title: $.props.note.title }), writing: false }),
		onPropsChange: ({ note }, previous) => (note === previous.note ? undefined : EditMessage.ReceivedNote()),
		update: {
			ChangedTitle: ($, { value }) => $.evolve({ form: EditForm.change("title", value) }),
			ClickedDelete: ($) =>
				$.model.writing ? $.model : $.evolve({ writing: true }).run(DeleteNote.make({ id: $.model.base.id, version: $.props.note.version })),
			ClickedRefresh: ($) => $.run(refresh($.props.note.id)),
			Deleted: ($) => $.run(Navigation.Notes.push().pipe(Command.asNoop)),
			Failed: ($, { message }) => $.evolve({ confirming: false, refused: message, writing: false }).send(ToastProvider, refused(message)),
			ReceivedNote: ($) => {
				const { note } = $.props;
				// As platform's forms do: a newer note replaces what was not typed over, and the last save wins.
				const dirty = $.model.form.values.title !== $.model.base.title;
				return dirty ? $.evolve({ base: note }) : $.evolve({ base: note, form: () => EditForm.init({ title: note.title }) });
			},
			Saved: ($, { note }) => $.evolve({ base: note, writing: false }),
			SubmittedForm: ($) => {
				if ($.model.writing) {
					return $.model;
				}
				const form = EditForm.submit($.model.form);
				const next =
					$.model.refused === null
						? $.evolve({ form: () => form })
						: $.evolve({ form: () => form, refused: null }).send(ToastProvider, settled($.model.refused));
				return Option.match(EditForm.validate(form).value, {
					onNone: () => next,
					onSome: ({ title }) => next.evolve({ writing: true }).run(SaveNote.make({ id: $.model.base.id, title, version: $.model.base.version })),
				});
			},
			ToggledDialog: ($, { open }) => $.evolve({ confirming: open }),
		},
		view: (h, { base, confirming, form }) => {
			const saving = h.isRunning(SaveNote);
			const deleting = h.isRunning(DeleteNote);
			const outline = h.button.attr("type", "button").class(buttonClass("outline"));
			return h.main.class(page, "space-y-6").children(
				h.a.attr("href", AppRoute.Notes.href()).class("underline").children("Back to notes"),
				h.h1.class("text-3xl font-semibold tracking-tight").children("Edit note"),
				outline.disabled(h.props.refreshing).on("click", EditMessage.ClickedRefresh()).children("Refresh"),
				h.form
					.attr("novalidate", "")
					.class("bg-card space-y-4 rounded-lg border p-5 shadow-sm")
					.on("submit", EditMessage.SubmittedForm())
					.children(
						textField(h, {
							field: EditForm.validate(form).fields.title,
							label: "Title",
							name: "title",
							onInput: (value) => EditMessage.ChangedTitle({ value }),
						}),
						h.button
							.attr("type", "submit")
							.class(buttonClass())
							.disabled(saving)
							.children(saving ? "Saving…" : "Save note"),
						h.p
							.attr("aria-live", "polite")
							.class("text-muted-foreground text-sm")
							.children(form.values.title === base.title ? "All changes saved" : "Unsaved changes"),
					),
				Dialog(h, {
					onEmit: {
						RequestedClose: () => EditMessage.ToggledDialog({ open: false }),
						RequestedOpen: () => EditMessage.ToggledDialog({ open: true }),
						Settled: () => undefined,
					},
					props: { open: confirming },
					view: (dialog) =>
						h.div(
							dialog.trigger(outline.disabled(saving || deleting)).children("Delete note"),
							dialog.portal(h.div)?.children(
								dialog.backdrop(h.div.class("fixed inset-0 isolate z-50 bg-black/80 backdrop-blur-xs")),
								dialog
									.popup(
										h.div.class(
											"fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-popover-foreground ring-1 ring-foreground/10 outline-none sm:max-w-sm",
										),
									)
									.children(
										dialog.title(h.h2.class("text-sm font-medium")).children("Delete this note?"),
										dialog.description(h.p.class("text-xs/relaxed text-muted-foreground")).children("This cannot be undone."),
										h.div.class("flex justify-end gap-2").children(
											h.button
												.attr("type", "button")
												.class(buttonClass("destructive"))
												.disabled(saving || deleting)
												.on("click", EditMessage.ClickedDelete())
												.children(deleting ? "Deleting…" : "Delete"),
										),
									),
							),
						),
				}),
			);
		},
	});
	return { DeleteNote, NoteEditor, provided: NoteEditor.pipe(Component.provide([SaveNote.layer, DeleteNote.layer])), SaveNote };
}

export function noteQuery(notes: NotesClient) {
	return live("notes.get", { query: (id: number) => notes.get.query({ id }) });
}

export function notePage(notes: NotesClient) {
	const Current = noteQuery(notes);
	const NoteEditor = shortNoteEdit(notes, Current.refresh);
	return Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "NotePage",
		props: Schema.Struct({ noteId: Schema.Number }),
		reads: { note: { provider: Current, select: (_model: null, props: { readonly noteId: number }) => props.noteId } },
	}).make({
		head: () => [Head.title("Edit note")],
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const result = h.reads.note;
			const note = AsyncResult.value(result);
			if (Option.isSome(note)) {
				return NoteEditor(h, { props: { note: note.value, refreshing: result.waiting } });
			}
			return AsyncResult.isFailure(result) && Option.exists(AsyncResult.error(result), isNotFound)
				? NotFound(h)
				: h.p.attr("role", "status").class("p-8").children("Loading…");
		},
	});
}

export function NotFound<M>(h: Html.H<M>) {
	return h.main
		.class("mx-auto max-w-md space-y-4 px-4 py-12")
		.children(
			h.h1("Note not found"),
			h.p("This note is no longer available."),
			h.a.attr("href", AppRoute.Notes.href()).class("underline").children("Back to notes"),
		);
}
