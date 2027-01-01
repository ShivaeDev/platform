# @shivaedev/form

Forms that keep what a person typed and check it with your schema. You name the fields and their words. The schema of the command says the rest: which control each field gets, what is valid, what the save sends.

```ts
import { Effect, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import { form } from "@shivaedev/form/ui/form.ts";

const NewExercise = Schema.Struct({
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => SecureRandom.uuidV4Unsafe()))),
	name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(80)),
	perSide: Schema.Boolean,
	restSeconds: Schema.NullOr(Schema.Int.check(Schema.isBetween({ maximum: 600, minimum: 10 }, { unit: "seconds" }))),
	tracks: Schema.Literals(["weightReps", "time"]),
});

export const NewExerciseForm = form({ name: "exercises.create", payload: NewExercise, run: createExercise }, (exercise, { save }) => [
	exercise.name("Name"),
	exercise.tracks("Counts", { time: "Time", weightReps: "Weight and reps" }),
	exercise.perSide("Per side"),
	exercise.restSeconds("Rest"),
	save("Save exercise"),
]);
```

`createExercise` is an Effect of your own; the command of a contract goes there as it is. A page draws the form as it draws a part, with `NewExerciseForm(h)`. What the page does with the answer is `onDone`, as on a button: `NewExerciseForm(h, { onDone: ({ id }) => set({ picked: id }) })`, or only a message, such as the `close` of a dialog. The controls come from [`kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme): load its CSS once.

A form in an app whose screens are React [is written another way](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/react.md).

## Edit a record

Hand the record in. It may have more fields than the command; only those of the command are sent.

```ts
const EditNote = form(updateNote, (note, { save }) => [note.title("Title"), note.body("Text"), save("Save")]);

EditNote(h, note);
EditNote(h, { ...note, onDone: close });
```

A field that is `null` or `undefined` in the record and that the command requires starts empty, such as the stars of a book that nobody has rated.

When a newer record arrives while somebody types, their fields stay and the others follow. A save sends the version of the record that stands in the form.

A form that asks for a photo and starts from a record has to be told the record's photo as well. Without it the form would show none, and a save would take the photo away.

What the form does not ask for has to come from the page, so leaving out `id` does not compile. The same holds for a field that the view shows only sometimes. The compiler sees that in the list of the view and in `row`, but not in a condition inside another element, such as `h.div(open && note.body("Text"))`. A new entry leaves out what has a default in the schema, such as an `id`. A choice with a default is still a decision: show it or hand it in.

## Which control a field gets

| The schema says                          | The form draws                                         | You write                                         |
| ---------------------------------------- | ------------------------------------------------------ | ------------------------------------------------- |
| Text or a number                         | A box. It grows when more than 200 characters fit.     | `note.title("Title")`                             |
| Literals or an enum                      | A button for each, or a list above six                 | `day.meal("Meal", { dinner: "Dinner", … })`       |
| An array of literals                     | Buttons that take several                              | `space.kinds("Lists", { eat: "Food", … })`        |
| An array of numbers or texts             | A box for each and an empty one                        | `goal.amounts("Quick amounts")`                   |
| A boolean                                | A checkbox                                             | `note.pinned("Pin it")`                           |
| A text with `format: "date"` or `"time"` | The phone's own picker                                 | `plan.day("Day")`                                 |
| A `Date` or `DateTime.Utc`               | A date and a time, in the zone you give                | `session.startsAt("When", { zone })`              |
| `Schema.Redacted`                        | A password                                             | `own.password("Password", { autocomplete: "…" })` |
| A union of structs                       | The choice, and below it the fields of the chosen case | see below                                         |
| A struct                                 | Nothing by itself: its fields are fields               | `move.address.city("City")`                       |

"(optional)" and the unit of a check stand behind the label by themselves. Give `null` a word where nothing is an answer: `{ easy: "Easy", null: "Not said" }`. For an id, or a number that the schema only limits, pass the choices as pairs: `session.clientId("Client", clients.map(({ id, name }) => [id, name]))`.

Each field takes `hint`, a line of small text that may be `false` while there is nothing to say, and `label: "hidden"` for words that only a screen reader says. A text also takes `placeholder` and `autocomplete`. A message for a value that is wrong [comes from the schema](#say-what-is-valid).

## Say what is valid

The schema is the only place that says what is valid, in its own words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter the order name" }))`. A check without a message says what to do in plain words: a blank `Schema.NonEmptyString` says `Required`, `Schema.isBetween({ maximum: 10_000, minimum: 500 })` says `Enter 500 to 10,000`, and with the annotations `{ unit: "mL" }` as its second argument `Enter 500 to 10,000 mL`. What has no better words, such as a pattern, says `This does not look right`, so give a pattern a message.

## Ask for one of several cases

```ts
plate.serving("Measure by", {
	grams: ["Weight", ({ grams }) => grams("Weight")],
	share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 1: "All" })],
});
```

Only the chosen case is sent. What somebody typed into another one is there again when they choose it again, and a field that two cases share keeps what it holds. The cases are told apart by a field that holds one word in each, such as `kind: Schema.Literal("grams")`.

## Read a field, fill a field

`field.value` is what the field holds right now, and `undefined` while that is not valid:

```ts
form(changeAmount, (item, { save }, { kcalPerGram }: { readonly kcalPerGram: number }) => [
	item.amount("Amount (g)", { hint: item.amount.value !== undefined && `${Math.round(item.amount.value * kcalPerGram)} kcal` }),
	save("Save"),
]);
```

The third argument is what the view needs from the page. The page hands it in beside the record: `ChangeAmount(h, { ...item, kcalPerGram })`.

`set` makes the message that fills fields, for a button or a component of your own: `Button(h, "50 g").on("click", set({ amount: 50 }))`. `h` and `set` come from the second argument, as `save` does. `sets` on a field fills others with each change: `list.kind("Kind", words, { sets: (kind) => ({ name: words[kind] }) })`. Both replace what the person typed there. Where that should stay, look first: `sets: (kind) => (list.name.value ? {} : { name: words[kind] })`.

`dirty` from the second argument is true while the form holds something that is not saved, for a line such as "Unsaved changes".

## Lay it out

`row(…)` puts pieces side by side while they fit, and `h` with the controls of `kit` draws anything else. Two forms that ask the same share a view: write it with `viewOf(Fields, (fields, ui) => […])` from `@shivaedev/form/ui/viewOf.ts` and hand it to both.

`looks` draws each choice your way. A screen reader still says its word:

```ts
rating.stars("Your rating", { 1: "1 star", 2: "2 stars", 3: "3 stars" }, { looks: (each) => (each <= (rating.stars.value ?? 0) ? "★" : "☆") });
```

Where the kit has no control for a field, `draw` takes one of your own, such as [`photoPicker`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#readme): `item.photoId.draw("Photo", photoPicker)`. It is a function that gets the field. `value` is what the field holds, and `set` makes the message that puts something else there, where `null` empties it:

```ts
import type { Own } from "@shivaedev/form/ui/types/ownControl.ts";

function placePicker({ h, set, value }: Own<string | null>) {
	return PlacePicker(h, { onEmit: { Picked: ({ id }) => set(id) }, picked: value ?? null });
}

item.placeId.draw("Place", placePicker);
```

Written for `string | null`, it takes a field that must hold a place and one that may hold none. Put `attributes` on the element that takes the focus, so that a screen reader says what is wrong with it. Where the next value hangs on the one before, `set` takes a function of the texts: `set((now) => [...now, id])`. What it holds is still sent when a choice takes it off the page, so clear it there with `sets`.

A box that somebody types into shows `texts` and not `value`, because `value` is `undefined` while the text is only half there, and the box would empty itself. It also needs a name of its own:

```ts
label.colour.draw("Colour", ({ attributes, h, set, texts }) =>
	InputBox(h)
		.attrs({ ...attributes, "aria-label": "Colour" })
		.value(texts[0] ?? "")
		.on("input", ({ value }) => set(value)),
);
```

In a message box, `{ enter: "saves" }` on a text lets Enter send it and Shift with Enter start a new line. A phone's keyboard has no Shift, so there Enter starts the line and the button sends. What is sent while another one is on its way goes out after it.

## Save it

| What happens                             | What the person sees                                                                                                                                             |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A value is wrong when they leave a field | What to do, beside the field                                                                                                                                     |
| They save with something wrong           | Every message, and the focus goes to the first one                                                                                                               |
| The server refuses a field               | Its words beside that field, until the field changes. Declare it as a [field rejection](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme). |
| The save fails in another way            | A notice in the corner of the page. The text stays.                                                                                                              |
| The save works, for something new        | The form is empty again, with what the page gives every new one. At a computer the focus is in its first field.                                                  |
| The save works, for a record             | What they saved                                                                                                                                                  |
| They leave the page during a save        | The save goes on, and the corner tells them when it failed                                                                                                       |
| They press twice                         | One save                                                                                                                                                         |

`save` takes the look of a button, such as `save("Delete for good", { variant: "destructive" })`, and only its icon with `save("Send", { icon: SendIcon, label: "hidden" })`. A command that asks for no field needs no form: that is a button with `runs`.

`says` tells in the corner what the save did, with the same words as on [`send`](https://github.com/ShivaeDev/platform/tree/main/packages/client#send-a-command), also when the form has gone by then:

```ts
EditBottle(h, {
	...bottle,
	onDone: close,
	says: ({ name, version }) => ({
		action: { label: "Undo", runs: send(api.water.changeBottle, { ...bottle, version }) },
		message: `Updated ${name}`,
	}),
});
```

The Undo sends the record from before with the version that the save made, or the server would refuse it as out of date.

A form with `autosave("Saves by itself")` in place of `save` saves whenever somebody is done with a field, and says how that went. It changes a record that is there, so it does not compile without one. What they have not finished when they leave the page is saved as well.

The notices stand in the corner that `sessionApp` of [`client`](https://github.com/ShivaeDev/platform/tree/main/packages/client#readme) puts on every page, also on a visitor's.

## Write for somebody else

Where a coach writes for a client, `formFor` takes the command of the person, and the page says who that is:

```ts
const EntryForm = formFor(
	(person) => api.diary.of(person).write,
	(entry, { save }) => [entry.title("Title"), save("Save")],
);

EntryForm(h, { ...entry, person: params.clientId });
```

Make the form outside the view, as every other one. What was typed for one client stays with that one.

## Come back to typed text

Under `sessionApp` a form keeps what somebody types on their device, and you write nothing for it. After a reload, or when they close the form and open it again, the text is there with "This is your text from before." and Start over above it. A record is known by its `id`, else by the ids of what it belongs to, else by its day. So a form for today that is open at midnight starts empty for the new day, and what was typed waits at the day before.

| What happens                                       | Their text                                                   |
| -------------------------------------------------- | ------------------------------------------------------------ |
| They save, or start over                           | Goes                                                         |
| They leave it for a week                           | Goes                                                         |
| They sign out, or their session ends               | Goes, and so does the text of every other form               |
| Somebody else signs in on the same browser         | Never shows to them, and goes                                |
| They open the form for another record              | Waits at the record it belongs to                            |
| The field is a password, or is named like a secret | Is never kept                                                |
| A visitor types it                                 | Is not kept, because the next one there may be somebody else |

The address that a visitor types into a field named `email` goes with them to their next form, so whoever forgot their password need not type it again. It is gone once they reload or sign in.

A record is told from another by its `id`, or by its other ids that are never `null` and its day where it has none. One that goes by anything else, such as a `slug`, or is one of several on the same day, needs a `key`: `EditTag(h, { ...tag, key: tag.slug })`, or the text for one tag would stand in the next. A form in each row of a list needs none, because each row is another record. Two forms of one page for the same record, or two that both add something new with the same command, need one each. Side by side they stop the page with an error that says so, and in two parts of it they would share their text.

## Install

An application on `@shivaedev/platform` already has it. Another one adds it with:

```sh
pnpm add @shivaedev/form effect
```
