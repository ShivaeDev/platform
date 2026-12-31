import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { bars } from "#test/notes/bars.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { clearText } from "#test/notes/ui/clearText.ts";
import { deletion } from "#test/notes/ui/deletion.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { textField } from "#test/notes/ui/textField.ts";

const Shown = Schema.toType(Note);
const Typed = Schema.Struct({ text: Schema.String, title: Schema.String });
const Message = UiSchema.TaggedEnum({
	Received: {},
	Refused: {},
	Saved: { note: Shown },
	Submitted: {},
	TypedText: { value: Schema.String },
	TypedTitle: { value: Schema.String },
});

function saveStatus(saving: boolean, dirty: boolean) {
	if (saving) {
		return "Saving…";
	}
	return dirty ? "Unsaved changes" : "All changes saved";
}

function wordsIn({ text, title }: typeof Typed.Type) {
	return { text, title };
}

function editor({ notes }: NotesApi) {
	const save = sends(notes.save, {
		failures: { NoteLocked: "message", NoteSyncing: "message", TitleTaken: "message" },
		onFailure: () => Message.Refused(),
		onSuccess: (note) => Message.Saved({ note }),
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ base: Typed, saving: Schema.Boolean, typed: Typed }),
		name: "NoteEditor",
		props: Schema.Struct({ note: Shown }),
	}).make({
		init: ($) => ({ base: wordsIn($.props.note), saving: false, typed: wordsIn($.props.note) }),
		onPropsChange: ({ note }, previous) => (note === previous.note ? undefined : Message.Received()),
		update: {
			Received: ($) => {
				const { base, typed } = $.model;
				const next = wordsIn($.props.note);
				return $.evolve({
					base: next,
					typed: { text: typed.text === base.text ? next.text : typed.text, title: typed.title === base.title ? next.title : typed.title },
				});
			},
			Refused: ($) => $.evolve({ saving: false }),
			Saved: ($, { note }) => $.evolve({ base: wordsIn(note), saving: false }),
			Submitted: ($) =>
				$.model.saving ? $.model : $.evolve({ saving: true }).run(save({ ...$.model.typed, id: $.props.note.id, version: $.props.note.version })),
			TypedText: ($, { value }) => $.evolve({ typed: { ...$.model.typed, text: value } }),
			TypedTitle: ($, { value }) => $.evolve({ typed: { ...$.model.typed, title: value } }),
		},
		view: (h, { base, saving, typed }) => {
			const dirty = typed.text !== base.text || typed.title !== base.title;
			return h.div(
				h.form
					.on("submit", Message.Submitted())
					.children(
						textField(h, { id: h.id("title"), label: "Title", onInput: (value) => Message.TypedTitle({ value }), value: typed.title }),
						textField(h, { id: h.id("text"), label: "Text", onInput: (value) => Message.TypedText({ value }), value: typed.text }),
						h.button.attr("type", "submit").children("Save"),
					),
				h.p.attrs({ "aria-busy": `${saving}`, "aria-live": "polite" }).children(saveStatus(saving, dirty)),
			);
		},
	});
}

function chart<Msg>(h: Html.H<Msg>, text: string) {
	const drawn = bars(text);
	return drawn !== undefined && h.figure.attr("aria-label", "Chart").children(drawn);
}

function sameNotebook({ notes }: NotesApi) {
	return queryView({
		name: "SameNotebook",
		queries: (_: { readonly note: Note }) => ({ mine: notes.list.query() }),
		view: (_, { mine }, { props: { note } }) =>
			mine
				.filter(({ id, notebook }) => id !== note.id && notebook === note.notebook)
				.map(({ title }) => title)
				.join(", "),
	});
}

export function editPage(api: NotesApi) {
	const ClearText = clearText(api);
	const DeleteNote = deletion(api);
	const Editor = editor(api);
	const SameNotebook = sameNotebook(api);
	return queryView({
		failures: { NoteLocked: ({ message }) => ({ message: `${message} Ask bob.` }), NoteSyncing: "message" },
		name: "NotePage",
		queries: ({ noteId }: { readonly noteId: number }) => ({ note: api.notes.get.query({ id: noteId }) }),
		title: "Note",
		view: (h, { note }, { refresh, refreshing }) =>
			h.main(
				h.h1(note.title),
				h.button.attr("type", "button").disabled(refreshing).on("click", refresh).children("Refresh"),
				Editor(h, { props: { note } }),
				ClearText(h, { props: { note } }),
				DeleteNote(h, { props: { note } }),
				chart(h, note.text),
				h.section.attr("aria-label", "Same notebook").children(SameNotebook(h, { props: { note } })),
				h.a.attr("href", NotesRoute.Note.href({ params: { noteId: note.id + 1 } })).children("Next note"),
			),
	});
}
