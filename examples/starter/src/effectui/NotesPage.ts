import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, UiSchema, Validation } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToastProvider } from "effect/ui/kit";
import type { NotesClient } from "#effectui/client.ts";
import { noteCreate as shortNoteCreate } from "#effectui/NoteCreate.ts";
import { NotesTable } from "#effectui/NotesTable.ts";
import { live, refused, rulesOf, sends, wordsOf } from "#effectui/platform.ts";
import { buttonClass, card, page, textField } from "#effectui/ui.ts";
import { Note } from "#modules/notes/model.ts";

const CreateForm = Validation.make({ title: rulesOf(Note.fields.title) });

export const CreateMessage = UiSchema.TaggedEnum({
	ChangedTitle: { value: Schema.String },
	FailedCreateNote: { message: Schema.String },
	SubmittedForm: {},
	SucceededCreateNote: { title: Schema.String },
});

export function noteCreate(notes: NotesClient) {
	class CreateNote extends Command.Service<CreateNote>()("notes/CreateNote", { args: { title: Schema.String }, success: CreateMessage }) {
		static readonly layer = this.toLayer(
			sends(notes.create, {
				onFailure: (error) => CreateMessage.FailedCreateNote({ message: wordsOf(error) }),
				onSuccess: ({ title }) => CreateMessage.SucceededCreateNote({ title }),
			}),
		);
	}
	const NoteCreate = Html.component({
		message: CreateMessage,
		model: Schema.Struct({ created: Schema.NullOr(Schema.String), form: CreateForm.State, sent: Schema.NullOr(Schema.String) }),
		name: "NoteCreate",
	}).make({
		init: () => ({ created: null, form: CreateForm.init({ title: "" }), sent: null }),
		update: {
			ChangedTitle: ($, { value }) => $.evolve({ form: CreateForm.change("title", value) }),
			FailedCreateNote: ($, { message }) => $.evolve({ sent: null }).send(ToastProvider, refused(message)),
			SubmittedForm: ($) => {
				// The button is only disabled once the page has rendered again, so a second press can still arrive.
				if ($.model.sent !== null) {
					return $.model;
				}
				const form = CreateForm.submit($.model.form);
				return Option.match(CreateForm.validate(form).value, {
					onNone: () => $.evolve({ form: () => form }),
					onSome: ({ title }) => $.evolve({ form: () => form, sent: title }).run(CreateNote.make({ title })),
				});
			},
			// What the person typed while the note was being saved starts the next one.
			SucceededCreateNote: ($, { title }) => {
				const typed = $.model.form.values.title;
				return $.evolve({ created: title, form: () => CreateForm.init({ title: typed === $.model.sent ? "" : typed }), sent: null });
			},
		},
		view: (h, { created, form }) => {
			const saving = h.isRunning(CreateNote);
			return h.form
				.attr("novalidate", "")
				.class("space-y-3")
				.on("submit", CreateMessage.SubmittedForm())
				.children(
					h.div.class("flex flex-col gap-3 sm:flex-row").children(
						textField(h, {
							attrs: { placeholder: "Something to remember" },
							field: CreateForm.validate(form).fields.title,
							label: "New note",
							name: "title",
							onInput: (value) => CreateMessage.ChangedTitle({ value }),
						}),
						h.button
							.attr("type", "submit")
							.class(buttonClass("default", "sm:mt-7"))
							.disabled(saving)
							.children(saving ? "Adding…" : "Add note"),
					),
					h.p
						.attr("aria-live", "polite")
						.class("text-muted-foreground text-sm")
						.children(created === null ? "Notes are saved to PostgreSQL." : `Added ${created}`),
				);
		},
	});
	return { CreateNote, NoteCreate, provided: NoteCreate.pipe(Component.provide(CreateNote.layer)) };
}

export function notesPage(notes: NotesClient) {
	const NoteCreate = shortNoteCreate(notes);
	const List = live("notes.list", notes.list);
	const Message = UiSchema.TaggedEnum({ ClickedRefresh: {} });
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "NotesPage",
		reads: { notes: { provider: List, select: () => undefined } },
	}).make({
		init: () => null,
		update: { ClickedRefresh: ($) => $.run(List.refresh(undefined)) },
		view: (h) => {
			const { notes: result } = h.reads;
			return h.main.class(page, "space-y-8").children(
				h.header
					.class("space-y-2")
					.children(
						h.p.class("text-muted-foreground text-sm font-medium").children("Your first app"),
						h.h1.class("text-3xl font-semibold tracking-tight").children("Notes"),
						h.p.class("text-muted-foreground").children("A small place for things worth keeping."),
					),
				h.section.attr("aria-label", "Add a note").children(h.div.class(card).children(h.div.class("px-6").children(NoteCreate(h, {})))),
				h.section
					.attrs({ "aria-busy": `${result.waiting}`, "aria-label": "Saved notes" })
					.class("space-y-4")
					.children(
						h.div
							.class("flex items-center justify-between")
							.children(
								h.h2.class("text-lg font-semibold").children("Saved notes"),
								h.button.class(buttonClass("outline")).disabled(result.waiting).on("click", Message.ClickedRefresh()).children("Refresh"),
							),
						AsyncResult.match(result, {
							onFailure: ({ cause }) => h.p.attr("role", "alert").children(wordsOf(cause)),
							onInitial: () => h.p.attr("role", "status").children("Loading…"),
							onSuccess: ({ value }) =>
								value.length === 0
									? h.p.class("text-muted-foreground text-sm").children("No notes yet. Add your first one above.")
									: NotesTable(h, { props: { notes: value } }),
						}),
					),
			);
		},
	});
}
