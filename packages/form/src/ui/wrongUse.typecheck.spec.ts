import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import type { Exercise, NewExercise, Saves } from "#test/apps/exercise.ts";
import type { Plate } from "#test/apps/plate.ts";
import { form } from "#ui/form.ts";

declare const h: Html.H<never>;
declare const create: Saves<typeof NewExercise>;
declare const eat: Saves<typeof Plate>;

const Note = Schema.Struct({ body: Schema.String, id: Schema.Number, title: Schema.String });
declare const update: Saves<typeof Note>;
const Account = Schema.Struct({ email: Schema.String, password: Schema.Redacted(Schema.String), size: Schema.Union([Schema.String, Schema.Number]) });
declare const enter: Saves<typeof Account, Exercise>;

form(update, (note) => [
	// @ts-expect-error The command has no such field.
	note.titel("Title"),
]);
form(create, (exercise) => [
	// @ts-expect-error Each choice has a word.
	exercise.tracks("Counts", { time: "Time" }),
]);
form(eat, (plate) => [
	// @ts-expect-error A date and time says in whose zone it is read.
	plate.loggedAt("When"),
	// @ts-expect-error A choice from the page has values of the field's type.
	plate.day("Day", [[3, "Three"]]),
	// @ts-expect-error Each case of a choice is asked for.
	plate.serving("By", { grams: ["Weight", ({ grams }) => grams("Weight")] }),
	// @ts-expect-error A control that an app draws itself is bound to the field.
	plate.note.draw("Note", (_control) => h.textarea),
]);
form(enter, (account) => [
	// @ts-expect-error A password says whether it is an old or a new one.
	account.password("Password"),
	// @ts-expect-error Text or a number is no question that one box can ask.
	account.size("Size"),
]);
form(create, (exercise, { button }) => [
	exercise.name("Name"),
	// @ts-expect-error A button fills fields of the command.
	button("Row", { sets: { nam: "Row" } }),
]);
// @ts-expect-error Page data and a field cannot share a name.
form(update, (note, { hint }, { title }: { readonly title: number }) => [note.title("Title"), hint(`${title}`)]);

const Titled = form(update, (note, { save }) => [note.title("Title"), save("Save")]);
Titled(h, { props: { body: "", id: 1 } });
// A record may lack what the form asks for.
Titled(h, { props: { body: "", id: 1, title: null } });
// @ts-expect-error The page hands in what the form doesn't ask.
Titled(h, { props: { id: 1 } });
// @ts-expect-error What the form doesn't ask for cannot be missing in the record.
Titled(h, { props: { body: null, id: 1 } });

const Sometimes = form(update, (note, { dirty, row }) => [note.body("Text"), row(dirty && note.title("Title"))]);
// @ts-expect-error A field that the form only sometimes shows comes from the page too.
Sometimes(h, { props: { id: 1 } });

const Counted = form(update, (note, { save }, { days }: { readonly days: number }) => [
	note.title("Title"),
	note.body("Text"),
	save(`For ${days} days`),
]);
// @ts-expect-error What the view needs from the page is asked for where the form stands.
Counted(h, { props: { id: 1 } });
