---
"@shivaedev/account": patch
"@shivaedev/client": patch
"@shivaedev/create-app": patch
"@shivaedev/form": minor
"@shivaedev/kit": minor
"@shivaedev/photos": patch
---

### Added

- `@shivaedev/form`: On Effect UI, `says` on a form tells in the corner what the save did, with an Undo if you like, and `save("Delete", { variant: "destructive" })` looks like the button it is. `{ icon, label: "hidden" }` leaves only the icon.
- `@shivaedev/form`: On Effect UI, `looks` on a choice draws each answer your way, such as stars or colours.
- `@shivaedev/kit`: `Choice` takes `looks`, which stands in place of its words.

### Breaking

- `@shivaedev/form`: On Effect UI, a form is drawn as a part is: `EditNote(h, { props: note, onEmit: { Saved: ({ value }) => … } })` is `EditNote(h, { ...note, onDone: (value) => … })`, and `NewNote(h, {})` is `NewNote(h)`. Put what stood in `slots: { end }` behind the form.
- `@shivaedev/form`: A form of `formFor` takes the person with the rest: `EntryForm(person)(h, { props })` is `EntryForm(h, { ...entry, person })`.
- `@shivaedev/form`: `save("Add", "Adding…")` is `save("Add")`. The button turns a wheel in place of its words, as every other one.
- `@shivaedev/form`: A control of your own gets one flat argument: `field.draw("Colour", (own) => own.given((h, { change }) => …))` is `field.draw("Colour", ({ h, set, value }) => …)`. `set(value)` puts a value there and `set(null)` empties the field. `change` is `set`, and `texts`, `attributes` and `place` stand beside it. `pick` is `looks` on the choice. `input` is an `InputBox(h)` from `kit` that shows `texts`, as [the guide](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/effect-ui.md#lay-it-out) shows: one that shows `value` empties itself while the text is not valid yet.
- `@shivaedev/form`: `hint("…")` is `hint` of a field, or a line of your own. `button("50 g", { sets })` is `Button(h, "50 g").on("click", set(…))`. What `saved` told is `says` or `onDone`.
- `@shivaedev/form`: A form with `autosave` does not compile without the record it changes, and `form(api.diary.of(person).write, …)` does not compile: write `formFor`.

### Fixed

- `@shivaedev/form`: A form that saves by itself sends what is left when somebody leaves the page, and a text that is sent while another is on its way goes out after it.
- `@shivaedev/form`: A record with an id and a day is told from the same id on another day, and a photo that comes or goes does not make it another record.
- `@shivaedev/form`: A double click on Add saves once and does not call the empty form wrong, and Start over keeps the focus in the form.
- `@shivaedev/form`: What was typed for one person is not in the form of the next, also with a command of your own in `formFor`. After a refused save the focus reaches a picker of your own.
- `@shivaedev/form`: Several rows of a list may have their form open at once without a `key`, a message does not point to what the one before was about, and a field that two cases of a choice share keeps what the record holds.
- `@shivaedev/form`: A control of your own may return several elements in an array.
- `@shivaedev/form`: Choices made with `map` compile as pairs, and Enter starts a new line on a phone in a text with `{ enter: "saves" }`.
- `@shivaedev/form`: Where every field saves by itself, quick taps are never taken back by a record that comes late, a date that is half typed is not saved as none, and a wrong field does not pull the focus away from the next one.
- `@shivaedev/form`: A change during the slow save of a new entry stays in the form and does not add a second entry.
- `@shivaedev/kit`: A button with only an icon is as tall as the field beside it, such as Send beside a message.
- `@shivaedev/client`: On Effect UI, a slow computer no longer tells somebody that what they have just deleted is gone.
