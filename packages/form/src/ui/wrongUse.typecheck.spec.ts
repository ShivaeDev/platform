import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import type { Exercise, NewExercise, Saves } from "#test/apps/exercise.ts";
import type { Plate, plateForm } from "#test/apps/plate.ts";
import { form } from "#ui/form.ts";
import { formFor } from "#ui/formFor.ts";
import { viewOf } from "#ui/viewOf.ts";

declare const h: Html.H<never>;
declare const create: Saves<typeof NewExercise>;
declare const loggedAt: Date;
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
]);
form(eat, (plate, _ui, { days }: { readonly days: readonly { readonly name: string; readonly value: string }[] }) => [
	plate.day(
		"Day",
		days.map(({ name, value }) => [value, name]),
	),
]);
const Plated = form(eat, (plate, { save }) => [plate.day("Day"), save("Save")]);
// @ts-expect-error The page hands in the whole case where the form doesn't ask for it.
Plated(h, { loggedAt, serving: { kind: "grams" } });
declare const plates: ReturnType<typeof plateForm>;
plates(h, { loggedAt, serving: { kind: "grams" } });
// @ts-expect-error A form starts with one of its cases.
plates(h, { loggedAt, serving: { kind: "cups" } });
form(enter, (account) => [
	// @ts-expect-error A password says whether it is an old or a new one.
	account.password("Password"),
	// @ts-expect-error Text or a number is no question that one box can ask.
	account.size("Size"),
]);
form(create, (exercise, { h: own, save, set }) => [
	exercise.name("Name"),
	// @ts-expect-error A button fills fields of the command.
	Button(own, "Row").on("click", set({ nam: "Row" })),
	// @ts-expect-error A button without words has an icon.
	save("Save", { label: "hidden" }),
]);
// @ts-expect-error Page data and a field cannot share a name.
form(update, (note, _ui, { title }: { readonly title: number }) => [note.title("Title", { hint: `${title}` })]);

const Titled = form(update, (note, { save }) => [note.title("Title"), save("Save")]);
Titled(h, { body: "", id: 1 });
// A record may lack what the form asks for.
Titled(h, { body: "", id: 1, title: null });
// @ts-expect-error The page hands in what the form doesn't ask.
Titled(h, { id: 1 });
// @ts-expect-error What the form doesn't ask for cannot be missing in the record.
Titled(h, { body: null, id: 1 });

const Sometimes = form(update, (note, { dirty, row }) => [note.body("Text"), row(dirty && note.title("Title"))]);
// @ts-expect-error A field that the form only sometimes shows comes from the page too.
Sometimes(h, { id: 1 });

const Counted = form(update, (note, { save }, { days }: { readonly days: number }) => [
	note.title("Title"),
	note.body("Text"),
	save(`For ${days} days`),
]);
// @ts-expect-error What the view needs from the page is asked for where the form stands.
Counted(h, { id: 1 });

// @ts-expect-error A form that saves by itself is drawn with the record it changes.
form(update, (note, { autosave }) => [note.title("Title"), note.body("Text"), autosave()])(h, { id: 1 });

declare const ofPerson: Saves<typeof Note> & { readonly subject: string };
// @ts-expect-error A form for somebody else is made once for each person, and not while a page draws.
form(ofPerson, (note) => [note.title("Title")]);
const WriteNote = formFor(
	() => ofPerson,
	(note, { save }, { person }: { readonly person: string }) => [note.title("Title"), note.body("Text"), save(`Save for ${person}`)],
);
WriteNote(h, { id: 1, person: "cleo" });
// @ts-expect-error Nothing says for whom.
WriteNote(h, { id: 1 });

// One view stands in the form that adds and in the one that edits, whose command takes an id as well.
const Entry = Schema.Struct({ title: Schema.String });
const Edited = Schema.Struct({ ...Entry.fields, id: Schema.String });
declare const edit: Saves<typeof Edited>;
form(
	edit,
	viewOf(Entry, (entry, { row }) => [row(entry.title("Title"))]),
);
