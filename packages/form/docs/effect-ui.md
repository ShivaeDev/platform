# A form on Effect UI

You name the fields and their words. The schema of the command says the rest: which control each field gets, what is valid, what the save sends.

```ts
import { Effect, Schema } from "effect";
import { form } from "@shivaedev/form/ui/form.ts";

const NewExercise = Schema.Struct({
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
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

`createExercise` is an Effect of your own; the command of a contract goes there as it is. The form is a component, so a page draws it with `NewExerciseForm(h, {})`, and `onEmit: { Saved: ({ value }) => … }` tells the page what the server answered. The controls come from [`kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme): load its CSS once.

## Edit a record

Hand the record in as `props`. It may have more fields than the command; only those of the command are sent.

```ts
const EditNote = form(updateNote, (note, { save }) => [note.title("Title"), note.body("Text"), save("Save")]);

EditNote(h, { props: note });
```

A field that is `null` or `undefined` in the record and that the command requires starts empty, such as the stars of a book that nobody has rated.

When a newer record arrives while somebody types, their fields stay and the others follow. A save sends the version of the record that stands in the form.

A form that starts from a record and asks for a photo has to be told the photo, too, because it would else show none and a save would take it away.

What the form does not ask for has to come from the page, so leaving out `props.id` does not compile. The same holds for a field that the view shows only sometimes. A new entry leaves out what has a default in the schema, such as an `id`. A choice with a default is still a decision: show it or hand it in.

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

"(optional)" and the unit of a check stand behind the label by themselves. Give `null` a word where nothing is an answer: `{ easy: "Easy", null: "Not said" }`. For an id, pass the choices of the page as pairs: `session.clientId("Client", clients.map(({ id, name }) => [id, name]))`.

Each field takes `hint`, a line of small text, and `label: "hidden"` for words that only a screen reader says. A message for a value that is wrong [comes from the schema](https://github.com/ShivaeDev/platform/tree/main/packages/form#declare-the-form).

## Ask for one of several cases

```ts
plate.serving("Measure by", {
	grams: ["Weight", ({ grams }) => grams("Weight")],
	share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 1: "All" })],
});
```

Only the chosen case is sent. What somebody typed into another one is there again when they choose it again.

## Read a field, fill a field

`field.value` is what the field holds right now, and `undefined` while that is not valid:

```ts
form(changeAmount, (item, { hint, save }, { kcalPerGram }: { readonly kcalPerGram: number }) => [
	item.amount("Amount (g)"),
	item.amount.value !== undefined && hint(`${Math.round(item.amount.value * kcalPerGram)} kcal`),
	save("Save"),
]);
```

The third argument is what the view needs from the page. It becomes a prop of the form beside the record.

`sets` fills other fields: on a button, `button("50 g", { sets: { amount: 50 } })`, or on a choice, `list.kind("Kind", words, { sets: (kind) => ({ name: words[kind] }) })`.

## Lay it out

`row(…)` puts pieces side by side while they fit, `hint("…")` is a line of small text, and `ui.h` draws anything else. Two forms that ask the same share a view: write it with `viewOf(Fields, (fields, ui) => […])` from `@shivaedev/form/ui/viewOf.ts` and hand it to both.

For a control of your own, bind each part of it. A field that is drawn without a bound control does not compile:

```ts
rating.stars.draw("Your rating", (stars) =>
	h.div.children(
		[1, 2, 3, 4, 5].map((each) => stars.pick(h.label.class("star"), each, `${each} stars`).children(each <= (stars.value ?? 0) ? "★" : "☆")),
	),
);
```

A picker that is a component of its own goes into `draw` as well, such as [`photoPicker`](https://github.com/ShivaeDev/platform/blob/main/packages/photos/docs/effect-ui.md): `item.photoId.draw("Photo", photoPicker)`. When you write one, `stars.given((h, { change, texts }) => …)` hands it what stands in the field, and `change` makes the message that puts something else there.

In a message box, `{ enter: "saves" }` on a text lets Enter send it and Shift with Enter start a new line.

## Save it

| What happens                             | What the person sees                                                                                                                                             |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A value is wrong when they leave a field | What to do, beside the field                                                                                                                                     |
| They save with something wrong           | Every message, and the focus goes to the first one                                                                                                               |
| The server refuses a field               | Its words beside that field, until the field changes. Declare it as a [field rejection](https://github.com/ShivaeDev/platform/tree/main/packages/errors#readme). |
| The save fails in another way            | A notice in the corner of the page. The text stays.                                                                                                              |
| They leave the page during a save        | The save goes on, and the corner tells them when it failed                                                                                                       |
| They press twice                         | One save                                                                                                                                                         |

A form with `autosave("Saves by itself")` in place of `save` saves whenever somebody is done with a field, and says how that went.

The notices stand in the corner that `sessionApp` of [`client`](https://github.com/ShivaeDev/platform/tree/main/packages/client#readme) puts on every page, also on a visitor's.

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

A record is told from another by its `id`, or by its other ids where it has none. Two forms of one page that save with the same command and show the same fields of the same record share their text, so give each one a `key`.
