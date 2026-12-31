import { type Effect, type Layer, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import type { NotesClient } from "#effectui/client.ts";
import type { NewExercise, Saves } from "#effectui/infer/exercises.ts";
import { createForm, editForm } from "#effectui/infer/formFor.ts";

declare const create: Saves<typeof NewExercise>;
declare const notes: NotesClient;
const given = () => ({ catalogSlug: null, id: "1", load: "external", perSide: false, restSeconds: null }) as const;

export const forgotten = createForm(create, { given, view: (ui, form) => ui.form(form.$, form.name("Name")) });
export const misspelled = createForm(notes.create, { view: (ui, note) => ui.form(note.$, note.titel("Title")) });
export const unnamedChoice = createForm(create, {
	given,
	view: (ui, form) => ui.form(form.$, form.name("Name"), form.tracks("Counts", { time: "Time" })),
});
export const Page = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Page",
	props: Schema.Struct({ row: Schema.Struct({ id: Schema.Number, title: Schema.String }) }),
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => editForm(notes.update).show(h, { row: h.props.row, view: (ui, note) => ui.form(note.$, note.title("Title")) }),
});

const Mine = UiSchema.TaggedEnum({ Clicked: {}, Done: {} });
class Upload extends Command.Service<Upload>()("Upload", { success: Mine }) {}
const Child = Html.component({ message: Mine, model: Schema.Null, name: "Child" }).make({
	init: () => null,
	update: { Clicked: ($) => $.run(Upload.make()), Done: ($) => $.model },
	view: (h) => h.button.on("click", Mine.Clicked()).children("child"),
});
export const nested = createForm(notes.create, { view: (ui, note) => ui.form(note.$, note.title("Title"), Child(inner, {})) });
declare const inner: Html.H<never>;
export const mounted: Layer.Layer<never, unknown, Provided> = BrowserHost.mount(nested, {}, document.body);
type Provided = R<ReturnType<NotesClient["create"]["run"]>>;
type R<T> = T extends Effect.Effect<infer _A, infer _E, infer S> ? S : never;
