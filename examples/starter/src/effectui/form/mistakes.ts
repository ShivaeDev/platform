import { type Effect, type Layer, Schema } from "effect";
import { Command, UiSchema, type View } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import type { NewExercise, Saves } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";
import type { SignIn } from "#effectui/form/rating.ts";
import { type Plate } from "#effectui/form/plate.ts";
import type { NotesClient } from "#effectui/client.ts";

declare const create: Saves<typeof NewExercise>;
declare const notes: NotesClient;
declare const h: Html.H<never>;

const Forgotten = form(create, (exercise, { save }) => [exercise.name("Name"), exercise.perSide("Per side"), save("Save")]);
export const forgotten = Forgotten(h, {});
export const misspelled = form(notes.create, (note) => [note.titel("Title")]);
export const unnamedChoice = form(create, (exercise) => [exercise.name("Name"), exercise.tracks("Counts", { time: "Time" })]);
export const Page = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Page",
	props: Schema.Struct({ row: Schema.Struct({ id: Schema.Number, title: Schema.String }) }),
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => form(notes.update, (note) => [note.title("Title")])(h, { props: h.props.row }),
});

const Mine = UiSchema.TaggedEnum({ Clicked: {}, Done: {} });
class Upload extends Command.Service<Upload>()("Upload", { success: Mine }) {}
const Child = Html.component({ message: Mine, model: Schema.Null, name: "Child" }).make({
	init: () => null,
	update: { Clicked: ($) => $.run(Upload.make()), Done: ($) => $.model },
	view: (h) => h.button.on("click", Mine.Clicked()).children("child"),
});
export const nested = form(notes.create, (note, { h }) => [note.title("Title"), Child(h, {})]);
export const mounted: Layer.Layer<never, unknown, Provided> = BrowserHost.mount(nested, {}, document.body);
type Provided = R<ReturnType<NotesClient["create"]["run"]>>;
type R<T> = T extends Effect.Effect<infer _A, infer _E, infer S> ? S : never;

// A choice with a default that nobody shows is a decision made for the person, so the page has to hand it in.
export const defaulted = form(create, (exercise, { save }) => [exercise.name("Name"), exercise.perSide("Per side"), save("Save")])(h, {});
export const behindCondition = form(notes.update, (note, { dirty }) => [dirty && note.title("Title")])(h, { props: { id: 1, version: 1 } });

const plain = { day: "2026-12-31", loggedAt: new Date() };
declare const eat: Saves<typeof Plate>;
export const caseWithoutItsField = form(eat, (plate) => [
	plate.serving("By", {
		grams: ["Weight", ({ grams }) => grams("Weight")],
		portions: ["Portions", () => null],
		share: ["Share", ({ share }) => share("Share", { 0.25: "A quarter", 0.5: "Half", 1: "All" })],
	}),
]);
export const forgottenCase = form(eat, (plate) => [plate.serving("By", { grams: ["Weight", ({ grams }) => grams("Weight")] })]);
export const noObviousControl = form(eat, (plate) => [plate.loggedAt("At")]);
const Address = Schema.Struct({ address: Schema.Struct({ city: Schema.String, street: Schema.String }) });
declare const move: Saves<typeof Address>;
export const halfGroup = form(move, (to) => [to.address.street("Street")])(h, {});
export const wrongProp = form(eat, () => [])(h, { props: { ...plain, serving: { kind: "grams", grams: "1" } } });
const Holed = form(notes.create, (note, { h }) => [h.div(note.title("Title")) as unknown as View.Element<never, any>]);
export const anyHides = Holed(h, {});

declare const enter: Saves<typeof SignIn>;
export const unsaidPassword = form(enter, (who) => [who.email("Email"), who.password("Password")]);
export const unboundOwn = form(eat, (plate, { h }) => [plate.note.draw("Note", () => h.textarea)]);
// What the view needs from the page is asked for where the form stands, beside the row.
export const noPageData = form(notes.create, (note, { save }, { days }: { readonly days: number }) => [
	note.title("Title"),
	save(`For ${days} days`),
])(h, {});
export const fillsWrong = form(create, (exercise, { button }) => [exercise.name("Name"), button("Row", { sets: { nam: "Row" } })]);
export const wrongChoices = form(eat, (plate) => [plate.day("Day", [[3, "Three"]])]);
export const nameTwice = form(notes.create, (note, { hint }, { title }: { readonly title: number }) => [note.title("Title"), hint(`${title}`)]);
export const nestedCondition = form(notes.update, (note, { dirty, row }) => [row(dirty && note.title("Title"))])(h, { props: { id: 1, version: 1 } });
