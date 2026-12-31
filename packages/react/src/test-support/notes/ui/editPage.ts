import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { Command, Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/adapters/sends.ts";
import { failureWords } from "@shivaedev/client/ui/failureWords.ts";
import { live } from "@shivaedev/client/ui/live.ts";
import { bars } from "#test/notes/bars.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { shown } from "#test/notes/ui/shown.ts";
import { textField } from "#test/notes/ui/textField.ts";

const Shown = Schema.toType(Note);
const Typed = Schema.Struct({ text: Schema.String, title: Schema.String });
const Message = UiSchema.TaggedEnum({
	Received: {},
	Refused: { why: Schema.String },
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
	class Save extends Command.Service<Save>()("notes/Save", {
		args: { id: Schema.Int, text: Schema.String, title: Schema.String, version: Schema.Int },
		success: Message,
	}) {
		static readonly layer = this.toLayer(
			sends(notes.save, {
				onFailure: (cause) => Message.Refused({ why: failureWords(cause) }),
				onSuccess: (note) => Message.Saved({ note }),
			}),
		);
	}
	return Html.component({
		message: Message,
		model: Schema.Struct({ base: Typed, saving: Schema.Boolean, typed: Typed }),
		name: "NoteEditor",
		props: Schema.Struct({ note: Shown }),
	})
		.make({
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
					$.model.saving
						? $.model
						: $.evolve({ saving: true }).run(Save.make({ ...$.model.typed, id: $.props.note.id, version: $.props.note.version })),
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
		})
		.pipe(Component.provide(Save.layer));
}

function chart<Msg>(h: Html.H<Msg>, text: string) {
	const drawn = bars(text);
	return drawn !== undefined && h.figure.attr("aria-label", "Chart").children(drawn);
}

export function editPage(api: NotesApi) {
	const Editor = editor(api);
	const Mine = live(api.notes.list);
	const One = live(api.notes.get);
	return Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "NotePage",
		props: Schema.Struct({ noteId: Schema.Number }),
		reads: {
			mine: { provider: Mine, select: () => undefined },
			note: { provider: One, select: (_: null, { noteId }: { readonly noteId: number }) => ({ id: noteId }) },
		},
	}).make({
		head: () => [Head.title("Note")],
		init: () => null,
		update: ($) => $.model,
		view: (h) =>
			shown(h, h.reads.note, (note) =>
				h.main(
					h.h1(note.title),
					Editor(h, { props: { note } }),
					chart(h, note.text),
					h.section.attr("aria-label", "Same notebook").children(
						Option.getOrElse(AsyncResult.value(h.reads.mine), () => [])
							.filter(({ id, notebook }) => id !== note.id && notebook === note.notebook)
							.map(({ title }) => title)
							.join(", "),
					),
					h.a.attr("href", NotesRoute.Note.href({ params: { noteId: note.id + 1 } })).children("Next note"),
				),
			),
	});
}
