# @shivaedev/form

Forms that keep what a person typed and check it with your schema. You name the fields and their words, and the schema of the command says the rest: which control each field gets, what is valid, what the save sends.

```ts
import { form } from "@shivaedev/form/ui/form.ts";
import { api } from "#client/api.ts";

export const ExerciseForm = form(api.exercises.create, (exercise, { save }) => [
	exercise.name("Name"),
	exercise.tracks("Counts", { time: "Time", weightReps: "Weight and reps" }),
	exercise.perSide("Per side"),
	exercise.restSeconds("Rest"),
	save("Save exercise"),
]);
```

Make the form outside the view, and draw it in a page or a dialog with `ExerciseForm(h)`. What the page does with the answer is `onDone`, as on a button: `ExerciseForm(h, { onDone: ({ id }) => set({ picked: id }) })`, or only a message, such as the `close` of a dialog. A function of yours that draws a form is `function settingsPage<M>(h: Html.H<M>, …)`, with `Html` from `effect/ui/html`. In place of a contract's command, `form` also takes `{ name, payload, run }` with an Effect of your own.

The form checks a field when somebody leaves it, saves once however often they press, and tells them when a save fails. Their text stays on the device until it is saved, also through a reload. Once it is saved, a form for something new is empty again. The controls come from [`kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme).

The form also works [in any Effect UI app](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/any-app.md), without the rest of Platform.

## Edit a record

Hand the record in. It may have more fields than the command; only those of the command are sent.

```ts
const EditNote = form(api.notes.update, (note, { save }) => [note.title("Title"), note.body("Text"), save("Save")]);

EditNote(h, { ...note, onDone: close });
```

When a newer record arrives while somebody types, their fields stay and the others follow. The save sends the `version` of the record that they started from or have since seen, so the server can refuse one that is out of date.

What the form does not ask for has to come from the page, such as `id`, or it does not compile. **A field that is shown only sometimes has to come from the page too.** The compiler sees that in the list of the view and in `row(…)`, but not in a condition inside another element, such as `h.div(open && note.body("Text"))`.

**A record without an `id` may need a `key`.** The form tells records apart by their `id`, else by the ids of what they belong to and their day. Where it is a `slug` or something else that tells them, write `EditTag(h, { ...tag, key: tag.slug })`, or the text that somebody typed for one tag stands in the next. Two forms on one page that add something new with the same command need a `key` each as well.

A form with `autosave("Saves by itself")` in place of `save` saves whenever somebody is done with a field, and what is left when they leave the page.

## Which control a field gets

| The schema says                          | The form draws                                                                    | You write                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Text or a number                         | A box, with number keys for a number. It grows when more than 200 characters fit. | `note.title("Title")`                                              |
| Literals or an enum                      | A button for each, or a list above six                                            | `day.meal("Meal", { dinner: "Dinner", … })`                        |
| An array of literals                     | Buttons that take several                                                         | `space.kinds("Lists", { eat: "Food", … })`                         |
| An array of numbers or texts             | A box for each and an empty one                                                   | `goal.amounts("Quick amounts")`                                    |
| A boolean                                | A checkbox                                                                        | `note.pinned("Pin it")`                                            |
| A text with `format: "date"` or `"time"` | The phone's own picker                                                            | `plan.day("Day")`                                                  |
| [`Days`][days], a span of them           | A calendar that shows which days are taken                                        | `loan.days("When", { taken, today })`                              |
| A `Date` or `DateTime.Utc`               | A date and a time, in the zone you give                                           | `session.startsAt("When", { zone })`                               |
| `Schema.Redacted`                        | A password, with an eye that shows it until it is sent                            | `own.password("Password", { autocomplete: "…" })`                  |
| A union of structs                       | The choice, and below it the fields of the chosen case                            | [see below](#ask-for-one-of-several-cases)                         |
| A list of structs                        | Its rows, which a person adds, moves and removes                                  | [see Lists][lists]                                                 |
| A list of structs, from a file           | A button for an Excel or CSV file                                                 | `club.members.fromFile("Your list", …)`                            |
| A record by key                          | A row or a field for each key                                                     | [see Tables][tables]                                               |
| A struct that may be missing             | A box to tick, and below it its fields                                            | `order.gift("This is a gift", gift)`                               |
| A struct                                 | Nothing by itself: its fields are fields. With a heading it is a group            | `move.address.city("City")`, or `move.address("Address", address)` |

[Lists of records, and choices among many][lists] shows how to ask for the lines of an invoice or for one of eight hundred customers. [Lists from Excel](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/spreadsheets.md) shows what goes into `fromFile`, and how the command deals with a list that comes twice. Nothing of a file is kept on the device.

A single day gets the calendar too when you give it `{ taken, today }`. [Book days][days] shows where both come from.

[lists]: https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/lists.md
[tables]: https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/tables.md
[days]: https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/book-days.md

Where nothing is an answer, give `null` a word: `{ easy: "Easy", null: "Not said" }`, also for a yes or no: `{ false: "No", null: "Not asked", true: "Yes" }`. For an id, or a number that the schema only limits, pass the choices as pairs: `session.clientId("Client", clients.map(({ id, name }) => [id, name]))`. Leave "(optional)" and units out of the label, because the form writes them.

Each field takes `hint` and `label: "hidden"`. In a message box, `{ enter: "saves" }` on a text lets Enter send it, and the box grows with the text however short its limit is.

## Say what is valid

The schema is the only place that says what is valid, in its own words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter the order name" }))`. The usual checks have words without it, such as "Enter 500 to 10,000 mL" for `Schema.isBetween({ maximum: 10_000, minimum: 500 }, { unit: "mL" })`. A pattern has none that help, so give it a message.

Where two fields have to fit together, check the struct, and `path` names the field that shows the message:

```ts
const Hours = Schema.Struct({ closes: Time, opens: Time }).check(
	Schema.makeFilter(({ closes, opens }) => closes > opens || { issue: "Closes before it opens", path: ["closes"] }),
);
```

What only the server can know, such as a name that is taken, is a `Conflict` or a `BadRequest` that [names its `field`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure). Its words stand beside that field.

## Ask for one of several cases

```ts
plate.serving("Measure by", {
	grams: ["Weight", ({ grams }) => grams("Weight")],
	share: ["Share", ({ share }) => share("Share", { 0.5: "Half", 1: "All" })],
});
```

Only the chosen case is sent. The cases are told apart by a field that holds one word in each, such as `kind: Schema.Literal("grams")`. A form can start with a case chosen and its fields empty: `EatPlate(h, { ...plate, serving: { kind: "grams" } })`.

## Read a field, fill a field

`field.value` is what the field holds right now, and `undefined` while that is not valid. What the view needs from the page is its third argument, and the page hands it in beside the record, `ChangeAmount(h, { ...item, kcalPerGram })`:

```ts
import { Button } from "@shivaedev/kit/Button.ts";

const ChangeAmount = form(api.food.changeAmount, (item, { h, save, set }, { kcalPerGram }: { readonly kcalPerGram: number }) => [
	item.amount("Amount (g)", { hint: item.amount.value !== undefined && `${Math.round(item.amount.value * kcalPerGram)} kcal` }),
	Button(h, "50 g").on("click", set({ amount: 50 })),
	save("Save"),
]);
```

`set` fills fields from a button. `sets` on a field fills others with each change: `list.kind("Kind", words, { sets: (kind) => ({ name: words[kind] }) })`. **Both replace what the person typed there.** Where that should stay, look first: `sets: (kind) => (list.name.value ? {} : { name: words[kind] })`.

`dirty`, beside `set`, is true while something is not saved.

## Suggest what somebody may be writing

`suggests` on a text offers names after a sign. The first of each pair is what then stands in the text, and begins with the sign that opens the list, such as `@` or `[[`. Where you join lists, each pair needs `as const`:

```ts
comment.text("Comment", { suggests: [["@all", "Everybody"], ...people.map(({ handle, name }) => [`@${handle}`, name] as const)] });
```

`Input` and `Textarea` of the kit take it too.

## Show a record that this person may not change

```ts
EditShop(h, { ...shop, readOnly: !mayEdit });
```

The same fields then show what is saved as words, with no save. The view gets `readOnly` to leave out buttons of its own. **The form protects nothing:** the server has to refuse the command, and a field that this person may not read must not be in the record.

## Open the page at a field

`startAt` unfolds what is around a field, scrolls there and puts the cursor in. It is written as a refusal of the server names a field: `EditQuest(h, { ...quest, startAt: "rewards.1.itemId" })`. Rows move, so a link in a mail holds the `id` of a row, and the page finds its place:

```ts
startAt: `lines.${order.lines.findIndex(({ id }) => id === params.line)}.quantity`,
```

## Lay it out

`row(…)`, beside `save`, puts pieces side by side while they fit, and `h` with the controls of `kit` draws anything else. Two forms that ask the same for all of a command share a view: write it with `viewOf(Fields, (fields, ui) => […])` from `@shivaedev/form/ui/viewOf.ts`, and call it in each form as `...placeFields(booking, ui)`. Its `ui` has `h`, `row` and `set`. What it needs from the page is the argument of a function that returns it.

`looks` draws each choice your way, while a screen reader still says its word:

```ts
rating.stars("Your rating", { 1: "1 star", 2: "2 stars", 3: "3 stars" }, { looks: (each) => (each <= (rating.stars.value ?? 0) ? "★" : "☆") });
```

Where the kit has no control for a field, `draw` takes one of your own. A photo has [`photoPicker`](https://github.com/ShivaeDev/platform/tree/main/packages/photos#readme). `value` is what the field holds, and `set` makes the message that puts something else there, where `null` empties it:

```ts
import type { Own } from "@shivaedev/form/ui/types/ownControl.ts";

function placePicker({ h, set, value }: Own<string | null>) {
	return PlacePicker(h, { onEmit: { Picked: ({ id }) => set(id) }, picked: value ?? null });
}

item.placeId.draw("Place", placePicker);
```

A box that somebody types into shows `texts` and not `value`. While the text is only half there, `value` is `undefined`, and the box would empty itself. A list of objects stays in `value` also while the schema refuses one of them. `attributes` go on the element that takes the focus, so that a screen reader says what is wrong with it:

```ts
label.colour.draw("Colour", ({ attributes, h, set, texts }) =>
	InputBox(h)
		.attrs({ ...attributes, "aria-label": "Colour" })
		.value(texts[0] ?? "")
		.on("input", ({ value }) => set(value)),
);
```

## Save it

`save` takes the look of a button: `save("Delete for good", { variant: "destructive" })`, or `save("Send", { icon: SendIcon, label: "hidden" })`. It is a `<button>`, so a class goes onto it: `save("Send").class("rounded-full")`. A command that asks for no field needs no form: that is a button with `runs`. Ctrl+S and Cmd+S save every form without a word from you.

`says` tells in the corner of the page what the save did, as on [`send`](https://github.com/ShivaeDev/platform/tree/main/packages/client#send-a-command). An Undo sends the record from before with the `version` that the save made, or the server would refuse it as out of date:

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

## When two people write the same

When somebody else saves a field that this person is typing in, the form shows what the other one wrote, and nothing is saved until they press "Keep mine" or "Take theirs" for that field. A form that saves by itself waits for the answer too. You write nothing for it: the form sees the change in the record that the page hands in. Who changed only other fields is not asked.

A record without an `id` or a day, such as the settings that a whole team shares, needs a `key` for this, because the form takes values without either for suggestions.

To show the other text in a place of your own, read `field.theirs`. It is `null` where they emptied the field, and `undefined` while nobody has to choose.

## Write for somebody else

Where a coach writes for a client, `formFor` from `@shivaedev/form/ui/formFor.ts` takes the command of the person, and the page says who that is:

```ts
const EntryForm = formFor(
	(person) => api.diary.of(person).write,
	(entry, { save }) => [entry.title("Title"), save("Save")],
);

EntryForm(h, { ...entry, person: params.clientId });
```

## What stays on the device

Typed text is kept for a week, and goes when it is saved or when anybody signs out. Where the page suggests today for something new, such as an expense, and the form asks for the day, what somebody began in the evening is there in the morning, still with the day of that evening. A password is never kept, nor what a visitor types. A field that holds a secret under an ordinary name, such as a recovery phrase in `words`, is kept, so make it `Schema.Redacted`.
