# Changelog

## 0.40.0 - 2027-01-02

### Added

- The form works in any Effect UI app, without the rest of Platform. Give `formLayer({ person })` beside your own services where you mount the app. [How](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/any-app.md)
- The `run` of a form may ask for services of your own. The page names them among its requirements, so the app doesn't compile without them.

### Fixed

- Pressing save on a page that a server drew, before the app has started, no longer reloads the page and loses what was typed.
- Two visitors of one page that a server drew no longer save something new under the same id.
- A field that the model no longer has is reported where the payload takes it, and not once more by every form that shows it.

### Breaking

- what stood directly under `src` for forms with React is gone, such as `form.ts`, `react.ts` and `useFieldAt.ts`. Forms come from `ui/form.ts` and `ui/formFor.ts`. `numberFromInput.ts` is called `NumberFromInput.ts`.

## 0.39.0 - 2027-01-02

### Added

- A list of structs asks for its rows one by one: `recipe.ingredients("Ingredients", "Ingredient", (each) => [each.foodId("Food", foods), each.grams("Amount")])`. A person adds, moves and removes rows and puts a removed one back, what is wrong is said in its row, and drafts, newer records and refusals of the server follow each row. Rows may be one of several cases and hold lists of their own. `value` reads the rows while somebody writes them, and `add` puts rows below them.
- A group that may be missing, `Schema.NullOr(Schema.Struct(…))`, is a box to tick with its fields below it: `order.gift("This is a gift", (gift) => [gift.from("From")])`. Until now it needed `.draw`.
- A struct drawn with a label is a group with a heading, `customer.address("Address", address)`, and the same `viewOf` fits a group, a group that may be missing and a row. `casesOf` from `@shivaedev/form/ui/casesOf.ts` shares the cases of a union.
- Pairs for a choice are searched by typing above fifteen. A third text in a pair is found as well, and tells two of the same name apart. A pair with `undefined` in it is not offered.

### Changed

- A text with `{ enter: "saves" }` is always a box that grows with what somebody types. With a limit of 200 letters or fewer it was one line, and the start of a longer text went out of sight.

### Fixed

- A form whose payload has a field of `Schema.Any` saves by itself again, where the compiler had asked for a save button because of days that the form doesn't have. Such a field is no longer taken for a yes or no: drawn without `.draw` it says "No control fits this by itself", and a form that doesn't draw it asks the page for its value. If that error is new, the value was missing in what the form sent.
- A saved choice that the page no longer offers because of what somebody changed in the form is told as "Pick again", where it was sent all the same.
- "Take theirs" asks before it gives up a text of more than 60 characters. Until now one press threw the text away.

### Breaking

- A view made with `viewOf` has no third argument. Make it a function that takes what it needs from the page and returns the view: `const lineOf = (products) => viewOf(Line, (line) => […])`. Its `ui` has `h`, `row` and `set`, and no `save`.
- A case that asks for nothing is its word alone: write `rest: "Rest"` in place of `rest: ["Rest", () => null]`.
- Pairs for a field that may be `null` need one that says what nothing is called, `[[null, "None"], ...pairs]`, and a yes or no that may be `null` needs its three words, `{ false: "No", null: "Not asked", true: "Yes" }`. Before, nobody could take such a choice back, and "not asked" looked like a no.

## 0.38.0 - 2027-01-02

### Added

- `fromFile` remembers on the person's device which columns they picked, so that next month's file from the same bank needs no picks. It goes when they sign out.
- A list of structs in a command takes its rows from an Excel or CSV file: `club.members.fromFile("Your list", (member) => [member.name("Name"), member.feeCents("Fee", euros)])`. The form finds the headings, asks for what the file leaves open, and says which lines need a repair. Beside it stands a template to download, which says what goes into each column and checks the lines in Excel. The new guide [Lists from Excel](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/spreadsheets.md) has the rest.

## 0.37.0 - 2027-01-02

### Added

- A field that is `Days` draws a calendar: `loan.days("When", { taken, today })`. Nobody picks across a day that is taken, and a person's own booking stays open for them. A field that is one `Day` gets the calendar too when it is given both, and is the phone's own picker without them.
- Every `Schema.Redacted` field has an eye at its end that shows what was typed, and hides it again once it is sent. Delete an eye of your own.

### Changed

- An empty `Schema.Redacted` field on Effect UI says what its schema says about it, and "Required" only where the schema says nothing.

### Fixed

- Something new that a person began in the evening, such as an expense, is still there in the morning. Where the page suggests today and the form asks for the day, the text was kept under yesterday's date and not found again. It comes back with the day it was begun for, and "Start over" takes today.

### Breaking

- A payload with a required `from: Day` and `to: Day` no longer draws two date fields, because they can stand in the wrong order. Write `days: Days` in the payload and `loan.days("When", { today })` in the form, and read `days.from` and `days.to` in the command.

## 0.36.4 - 2027-01-01

### Changed

- A screen reader hears words that are true for every form: "One moment…" and "Done" instead of "Saving…" and "Saved", and a refused form names what to fix without "Not saved." before it. Until now signing in and deleting an account said that something was saved. A test that reads these words needs the new ones.

## 0.36.3 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.

## 0.36.2 - 2027-01-01

### Changed

- The sentence below a field no longer has `role="alert"`, because the form already tells it to a screen reader. A test that looks for the role finds the sentence by its words or as the field's description.

### Fixed

- A screen reader hears each mistake and each save once, and hears a new mistake after a save that was refused.

## 0.36.1 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.9.0 to 0.10.0.
- Update `@shivaedev/contract` from 0.90.1 to 0.91.0.
- Update `@shivaedev/kit` from 0.7.2 to 0.8.0.

## 0.36.0 - 2027-01-01

### Added

- a form on Effect UI can start with a case chosen and leave its fields to the person: `EatPlate(h, { serving: { kind: "grams" } })`.

### Fixed

- When somebody else changed a field that the page draws by itself, the question whose to save names the field, such as "Hero image", instead of "something".

## 0.35.1 - 2027-01-01

### Fixed

- On Effect UI, a control of your own for a list of objects keeps its `value` while the schema refuses something in it. It got `undefined`, so the rows disappeared while somebody typed.

## 0.35.0 - 2027-01-01

### Added

- On Effect UI, `says` on a form tells in the corner what the save did, with an Undo if you like, and `save("Delete", { variant: "destructive" })` looks like the button it is. `{ icon, label: "hidden" }` leaves only the icon.
- On Effect UI, `looks` on a choice draws each answer your way, such as stars or colours.
- On Effect UI, `save("Send")` takes what any button takes, such as `.class("rounded-full")`.
- On Effect UI, a form asks "Keep mine" or "Take theirs" for each field that somebody else has saved while a person was typing in it, and saves nothing before the answer. `field.theirs` holds what the other one wrote until then. A record without an `id` or a day needs a `key` to be asked about.

### Fixed

- A form that saves by itself sends what is left when somebody leaves the page, and a text that is sent while another is on its way goes out after it.
- A record with an id and a day is told from the same id on another day, and a photo that comes or goes does not make it another record.
- A double click on Add saves once and does not call the empty form wrong, and Start over keeps the focus in the form.
- What was typed for one person is not in the form of the next, also with a command of your own in `formFor`. After a refused save the focus reaches a picker of your own.
- Several rows of a list may have their form open at once without a `key`, a message does not point to what the one before was about, and a field that two cases of a choice share keeps what the record holds.
- A control of your own may return several elements in an array.
- Choices made with `map` compile as pairs, and Enter starts a new line on a phone in a text with `{ enter: "saves" }`.
- Where every field saves by itself, quick taps are never taken back by a record that comes late, a date that is half typed is not saved as none, and a wrong field does not pull the focus away from the next one.
- A change during the slow save of a new entry stays in the form and does not add a second entry.
- A form for something new goes back to what the page gives it after a save. It kept a photo, a cost or any other field that the page passes as empty, so the next entry was saved with them too.

### Breaking

- On Effect UI, a form is drawn as a part is: `EditNote(h, { props: note, onEmit: { Saved: ({ value }) => … } })` is `EditNote(h, { ...note, onDone: (value) => … })`, and `NewNote(h, {})` is `NewNote(h)`. Put what stood in `slots: { end }` behind the form.
- A form of `formFor` takes the person with the rest: `EntryForm(person)(h, { props })` is `EntryForm(h, { ...entry, person })`.
- `save("Add", "Adding…")` is `save("Add")`. The button turns a wheel in place of its words, as every other one.
- A control of your own gets one flat argument: `field.draw("Colour", (own) => own.given((h, { change }) => …))` is `field.draw("Colour", ({ h, set, value }) => …)`. `set(value)` puts a value there and `set(null)` empties the field. `change` is `set`, and `texts`, `attributes` and `place` stand beside it. `pick` is `looks` on the choice. `input` is an `InputBox(h)` from `kit` that shows `texts`, as [the guide](https://github.com/ShivaeDev/platform/tree/main/packages/form#lay-it-out) shows: one that shows `value` empties itself while the text is not valid yet.
- `hint("…")` is `hint` of a field, or a line of your own. `button("50 g", { sets })` is `Button(h, "50 g").on("click", set(…))`. What `saved` told is `says` or `onDone`.
- A form with `autosave` does not compile without the record it changes, and `form(api.diary.of(person).write, …)` does not compile: write `formFor`.

## 0.34.1 - 2027-01-01

### Fixed

- A refused save opens the closed section in which the wrong field stands.

## 0.34.0 - 2027-01-01

### Added

- `formFor((person) => api.diary.of(person).write, …)` is a form that writes for somebody else.
- `{ enter: "saves" }` lets Enter send a text, and `given` hands a field to a component of your own.

### Changed

- A record may hold `null` or `undefined` in a field that the command requires and the form asks for. The field starts empty.
- On Effect UI, a form that starts from a record with an `id` and asks for a photo does not compile until it is handed the photo, and a list that is too long says "Choose at most 6".

### Fixed

- On Effect UI, a field that somebody changed and put back as it was follows a newer version of the record again. It kept the old text, and the next save wrote that over what somebody else had saved.

## 0.33.2 - 2026-12-31

### Changed

- The fields are drawn with the new controls of `@shivaedev/kit`, so load the `kit.css` of the same version.

### Fixed

- What somebody typed is never in the address when they press Save before the app has started.

## 0.33.1 - 2026-12-31

### Fixed

- Enter in a form of `@shivaedev/form/ui/form.ts` before the app has started no longer puts what was typed, such as a password, into the address. The text stays in its fields.

## 0.33.0 - 2026-12-31

### Added

- On Effect UI, the address that a visitor typed to sign in stands in the form for a forgotten password.

### Fixed

- On Effect UI, a form on a page that the build wrote is taken over when the app starts, a person who signs in within half a second after somebody else saves their own answer, and the words after a refused save no longer end in two periods.

## 0.32.0 - 2026-12-31

### Added

- under `sessionApp`, a form on Effect UI keeps typed text on the device for a week. It belongs to the person who typed it and goes when they sign out.
- `form` from `@shivaedev/form/ui/form.ts` makes a form for Effect UI out of a command. The view names the fields and their words; the schema decides the controls, what is valid and what is sent. See [its page](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/effect-ui.md).

### Fixed

- On Effect UI, a screen reader no longer hears two periods after a refusal that is a sentence.

### Breaking

- What keeps a person's typed text on the device moved to `@shivaedev/client`, so that both view libraries share it. Import `DraftStorage`, `DraftStorageProvider`, `DraftFiles` and `StoredFile` from `@shivaedev/client/DraftStorage`, and `draftSession` and `browserDraftStorage` from `@shivaedev/client/adapters/…`.

## 0.31.3 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.

## 0.31.2 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.31.1 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.

## 0.31.0 - 2026-12-26

### Added

- Store files beside a draft, under the same owner and with the same end.

### Breaking

- `DraftPersistence` needs `files`, the place where the files of a draft are stored. An app that uses `useCreate` and `useEditor` changes nothing.

## 0.30.0 - 2026-12-25

### Added

- A number check takes the unit of its field: `Schema.isBetween({ maximum: 10_000, minimum: 500 }, { unit: "mL" })` says `Enter 500 to 10,000 mL`.

### Changed

- A check without a message of its own speaks to the person and no longer in Effect's words. A number outside its range says `Enter 500 to 10,000` and not `Expected a value between 500 and 10000`. A number that is not whole, text that is too long and a space at the end have such words too. Everything else says `This does not look right`. A message in the schema still wins. A test that reads one of the old messages needs the new words.

## 0.29.1 - 2026-12-25

### Changed

- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.

## 0.29.0 - 2026-12-24

### Added

- `NumberFromInput` and `OptionalNumberFromInput` from `@shivaedev/form/numberFromInput.ts` read the text of a number input. The first refuses a blank, the second reads it as `null`.

## 0.28.0 - 2026-12-24

### Breaking

- `useDirty` is gone. Write `useAtomValue(form.dirty)` with `useAtomValue` from `@effect/atom-react`.
- `emptyAsNull` is gone. An app that uses it copies the function into its own code:

  ```ts
  export function emptyAsNull<TSchema extends Schema.Constraint & Schema.Top>(inner: TSchema) {
  	return Schema.Union([Schema.Literal(""), inner]).pipe(
  		Schema.decodeTo(Schema.NullOr(Schema.toType(inner)), {
  			decode: SchemaGetter.transform((value) => (value === "" ? null : value)),
  			encode: SchemaGetter.transform((value) => (value === null ? "" : value)),
  		}),
  	);
  }
  ```
- A field no longer shows a message because somebody left it. It shows one once they have changed it or pressed the button. `onBlur` is gone from `useField` and `useFieldAt`, and `blur` from the form. Delete every `onBlur={field.onBlur}` and the `onBlur` in the props of your own fields; the typecheck names them.

## 0.27.1 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.

## 0.27.0 - 2026-12-23

### Added

- `form.origins.value` holds, for each edited field, the value that the edit grew from. A newer value from the server does not move it, and it comes back with the draft after a reload. Compare it with the server's current value to refuse a save that would overwrite someone else's change.

## 0.26.0 - 2026-12-23

### Fixed

- after a new entry is saved, its values no longer come back in the empty form when the person writes in another field while the save runs. A second save could then store the same entry again.

### Breaking

- `Invalid` has no `formMessage`. Read the message about the form as a whole from `form.errorAt([])`.

## 0.25.0 - 2026-12-23

### Added

- A form has `fromBefore`, which is true while it holds text that an earlier visit left.

### Changed

- A draft leaves out a field whose name the log would mask, such as `currentPassword` or `accessToken`, at any depth, also when its schema is plain text.
- A field that cannot be stored, such as a picked photo, no longer keeps the other fields out of the draft.

### Breaking

- A form stores nothing while nobody is signed in.
- A `DraftStorage` of your own needs `keys(start)`, which lists the stored keys that begin with `start`, and its `removeItem` removes without a comparison when `expected` is missing. Under `SessionBoundary`, merge its `DraftStorageProvider` Layer into `persist`.
- Drafts that an earlier version stored are not read again, and stay in the browser until the application removes their keys.
- `usePersistedDraft`, `@shivaedev/form/unsavedWork.ts` and `@shivaedev/form/adapters/draftPersistence.ts` are gone. A form made with `form` keeps nothing; use `useEditor` or `useCreate`.

## 0.24.0 - 2026-12-22

### Added

- A form on the screen says by itself that it holds unsaved changes. `unsavedWork` from `@shivaedev/form/unsavedWork.ts` is `true` while any form of the page does.

### Changed

- A rejection of a row that has its own `id` moves with the row without being told to.
- A form calls the `storage` of its `persistedDraft` once. A custom `DraftStorage` reports the changes of other forms in the same window through `subscribe`, and leaves out the changes of the form that subscribed.

### Fixed

- After a reload, an input could show the server's value while the form said that it had unsaved changes. The input now shows the draft that came back, also when nothing around it renders again.
- A draft whose storage answers late fills in the fields that the person has not typed in since.
- A form that is opened again while its save is still running empties once the save has succeeded. It kept showing what had been saved, so a second press on the button could save it twice. The browser tells only its other windows about a stored change, and now `browserDraftStorage` tells the other forms of the same window too.

### Breaking

- `form` no longer takes `requiredMessages`. Give the field's schema the words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter a name" }))`.
- `form` no longer takes `checks` and `debounce`. Put a check that asks the server into the field's schema with `SchemaGetter.transformEffect`, or let the save reject the field.
- `form` no longer takes `arrayKeys`. Give each row a string or number `id` that no other row has; a rejection follows its row by it.
- A form no longer has `choices`, and neither has what `useField` returns. List the choices from the literals of the field's schema, such as `Visibility.literals`.
- A form no longer has `omit` and `omitAt`. To let someone clear a value, make the field `emptyAsNull` or save its empty text; `revert` still removes an optional key that was added.
- `rejecting` and `RejectField` are gone from `@shivaedev/form/fieldRejection.ts`. Call `submitter.fail(field, message)` in `onSubmit` for the failure that belongs to a field; `useCreate` and `useEditor` place declared field rejections by themselves.
- The types `Checks`, `ArrayKeys`, `OptionalKeys` and `OptionalPath` are gone from `@shivaedev/form`.

## 0.23.5 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.23.4 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.

## 0.23.3 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.

## 0.23.2 - 2026-12-09

### Changed

- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.

## 0.23.1 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.19.0 to 0.20.0.

## 0.23.0 - 2026-12-08

### Breaking

- Remove `number` from `@shivaedev/form/field.ts`. Declare a required numeric input field as `Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))))`, which is what `number()` composed; `Schema.FiniteFromString` alone decodes a blank input to `0`. For `number({ optional: true })`, where a blank input means `null`, declare `Schema.Trim.pipe(Schema.decodeTo(emptyAsNull(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString)))))` with `emptyAsNull` from `@shivaedev/form/emptyAsNull.ts`. Add `Schema.isGreaterThanOrEqualTo`, `Schema.isLessThanOrEqualTo` or `Schema.isInt` checks to the inner `Schema.FiniteFromString` with `.check(...)` for the old `min`, `max` and `integer` options.
- Remove `NumberOptions` from `@shivaedev/form/field.ts`. Express its `min`, `max` and `integer` options as the Schema checks above, and `optional` as `emptyAsNull`.
- Remove `list` from `@shivaedev/form/field.ts`. Declare a bounded array with `Schema.Array(item).check(Schema.isMaxLength(max))`, adding `Schema.isMinLength(min)` for a minimum.
- Remove `ListOptions` from `@shivaedev/form/field.ts`. Express its `max` and `min` as the `Schema.isMaxLength` and `Schema.isMinLength` checks above.
- Remove `numberInput` from `@shivaedev/form/numberInput.ts`. Bind the field to `<input type="text" inputMode="decimal">` with its `name`, `value` and `onBlur`, and an `onInput` or `onChange` handler that passes `event.currentTarget.value` to the field's `onChange`. Keep a text input: a native number input can erase invalid text before the form receives it, so its Schema feedback cannot show.
- Remove `useList` from `@shivaedev/form/useList.ts`. Read the array with `useField(form, name)`, pass the whole next array to its `onChange` to add, edit or remove items, and read item feedback with `useAtomValue(form.errorAt([name, index]))`.

## 0.22.2 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.17.0 to 0.18.0.

## 0.22.1 - 2026-12-07

### Fixed

- An optional `Schema.Redacted` field (`Schema.optional(Schema.Redacted(...))`) binds through `useField` as its plain value like a required one, so the form state and submission hold it `Redacted`.
- A persisted draft leaves out an optional Redacted field and a Redacted field inside a `Schema.NullOr` struct, and restoring the draft puts them back at their `initialValues`.

## 0.22.0 - 2026-12-07

### Added

- A form exposes the `schema` it was made with.

### Fixed

- A form with a `Schema.Redacted` field persists its draft again: the draft leaves every Redacted field out, nested ones included, and restoring it puts them back at their `initialValues`. Before, the field's `"<redacted>"` placeholder made every draft of that form fail to store.

### Breaking

- `useField` and `useFieldAt` bind a `Schema.Redacted` field as its plain value: `value` is the unwrapped input and `onChange` wraps what it receives with `Redacted.make`, keeping the schema's `label`, while the form's state and submission keep the field `Redacted`. To migrate, replace `value={Redacted.value(field.value)}` with `value={field.value}` and `onChange={(event) => field.onChange(Redacted.make(event.target.value))}` with `onChange={(event) => field.onChange(event.target.value)}`.

## 0.21.5 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.16.0 to 0.17.0.

## 0.21.4 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.

## 0.21.3 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.21.2 - 2026-11-22

### Fixed

- A form with `savedValues` whose save a refresh overtook now shows the server's normalized value when that refresh already carries the saved value, instead of keeping the typed input until a later refresh that never comes. Fields edited after submitting keep their input. `useEditor` hits this when the record's pushed refetch arrives before the save's own answer.

## 0.21.1 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.

## 0.21.0 - 2026-11-21

### Breaking

- import from `@shivaedev/form/numberInput.ts` instead of `@shivaedev/form/adapters/numberInput.ts`, which moved out of `adapters/`.
- import from `@shivaedev/form/react.ts` instead of `@shivaedev/form/adapters/react.ts`, which moved out of `adapters/`.
- import from `@shivaedev/form/useFieldAt.ts` instead of `@shivaedev/form/adapters/useFieldAt.ts`, which moved out of `adapters/`.
- import from `@shivaedev/form/useList.ts` instead of `@shivaedev/form/adapters/useList.ts`, which moved out of `adapters/`.

## 0.20.1 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.

## 0.20.0 - 2026-11-20

### Breaking

- `FieldRejectionMapping` is removed; the React form hooks no longer take `rejectField`. `rejecting` and `RejectField` are unchanged for a form used directly.

## 0.19.5 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- `FieldRejectionMapping` no longer requires `rejectField` when a save's error has a plain `string` `field`, such as `Conflict` and `BadRequest` from `@shivaedev/errors/taxonomy.ts`. The default `fieldRejectionOf(fields)` shows a rejection naming a form field on that field and leaves any other rejection, or one without a field, as the save failure. A `field` that includes literal names the form lacks still requires `rejectField`.

## 0.19.4 - 2026-11-19

### Changed

- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.

## 0.19.3 - 2026-11-11

### Changed

- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.

## 0.19.2 - 2026-11-08

### Changed

- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.

## 0.19.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.19.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.18.0 - 2026-11-05

### Added

- `omit(name)` and `omitAt(path)` remove optional keys while preserving sibling values.

### Fixed

- Dirty tracking, receive, revert and save distinguish missing keys from present `undefined`. Schema-permitted explicit `undefined` remains an assigned value.

### Breaking

- Remove the unused `withoutField` export from `@shivaedev/form/messages.ts`. Consumers that remove a field's message should filter the entries of their own message record with `Object.entries` and rebuild it with `Object.fromEntries`.
- Paths no longer traverse optional or nullable parents. Read the parent ref to observe absence and use `change` or `changeAt` to supply the complete group, including required siblings.

## 0.17.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.17.0 - 2026-11-04

### Added

- Forms expose typed nested field refs and edits, with a React hook for nested inputs and their path feedback.

### Fixed

- A zero `debounce` runs advisory field checks without scheduling a timer.

## 0.16.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.15.0 - 2026-11-04

### Added

- `Field.number({ optional, min, max, integer })` supplies a finite numeric string codec with inclusive bounds and blank-as-null optional values. `numberInput` binds the encoded text to an input without losing invalid input.
- `Field.list(item, { min, max })` bounds arrays with native Schema checks. The React `useList` hook adds, edits and removes items and exposes feedback for each current item.

## 0.14.0 - 2026-11-03

### Added

- Persist drafts through asynchronous native Effect storage operations, with optional observation across editors. Observed changes preserve local edits and adopt untouched fields.

### Fixed

- Clear only the submitted draft revision after a successful save, keeping newer stored input from another editor. Serialize asynchronous writes and clears, and condition metadata writes on the owned revision.

### Breaking

- Custom `DraftStorage.removeItem` implementations must accept `(key, expected)` and atomically remove only when the stored serialized value equals `expected`. Custom `setItem(key, value, expected?)` implementations must also compare atomically when `expected` is supplied, so rebasing accepted fields cannot overwrite newer stored input. Replace unconditional mutations with conditional mutations at the storage owner; writes without `expected` still store new local input. The browser adapter handles this contract; providers can keep synchronous reads and writes or return native Effects.
- Lower-level `Persistence` integrations use `observe` and `revision` in place of `read`; mount the draft's atoms to own observation. Core form consumers mount `form.dirty` before reading restored input; asynchronous restoration arrives through the existing field refs. Form's React hooks attach this lifetime automatically.

## 0.13.1 - 2026-11-03

### Changed

- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.

## 0.13.0 - 2026-11-03

### Added

- The `draftPersistence` Effect from `@shivaedev/form/adapters/draftPersistence.ts` acquires `DraftStorageProvider` and the Clock for draft storage, timestamps and expiry. Provide `browserDraftStorage` from `@shivaedev/form/adapters/browserDraftStorage.ts` for best-effort localStorage persistence.
- Form's `validate` atom reveals schema feedback and returns an encoded and decoded snapshot through the configured runtime without calling `onSubmit` or accepting the draft.

### Breaking

- Import React hooks and `DraftSessionContext` from `@shivaedev/form/adapters/react.ts` instead of `@shivaedev/form/client/react.ts`. Import the low-level `persistence` bridge from `@shivaedev/form/adapters/persistence.ts` instead of `@shivaedev/form/persistence.ts`.
- `usePersistedDraft` requires explicit storage alongside time. Replace `BrowserDraftConfig` with `PersistedDraftConfig` from `@shivaedev/form/persistence.ts`, acquire `persistence` with `yield* draftPersistence.pipe(Effect.provide(browserDraftStorage))` during Effect setup, and pass `persistedDraft: { key, ...persistence }`.

## 0.12.0 - 2026-11-02

### Fixed

- Form save rejection mappings pass nested paths to the submitter, so feedback appears on the rejected value. Automatic recognition uses the shared `@shivaedev/errors` decoder.

### Breaking

- Import `FieldRejection`, `RejectField`, `FieldRejectionMapping`, `fieldRejectionOf` and `rejecting` from `@shivaedev/form/fieldRejection.ts` instead of `@shivaedev/react/fieldRejection.ts`. The React module is removed. `FieldRejection.field` now accepts a form path tuple as well as a top-level name; consumers that read it must handle both. Return `{ field: ["profile", "name"] as const, message }` from `rejectField` to attach a save rejection to a nested value.

## 0.11.0 - 2026-11-02

### Added

- Read whole-form Schema refinement messages with `errorAt([])` after submission and with `Invalid.formMessage` on invalid submissions.
- Form and React submission configurations accept a `savedValues` mapping to normalize a successful submission against its captured baseline while retaining later field edits.

### Fixed

- Hide previous asynchronous Schema messages on top-level fields while decoding changed input.
- Editors preserve newer received baselines when an earlier save completes, and merge normalized saved fields without erasing later edits.
- Create forms retain optional keys removed while a submission is in flight when resetting their inputs.
- Nested field refs read and write object properties and array elements without overflowing the stack.
- Keep a field's server rejection when it loses focus without a value change. Changing the rejected input still clears the server message.

### Breaking

- `messageAtPath(issue, [])` now selects only whole-form issues. Pass a field path such as `["name"]` to select that field's first message.

## 0.10.0 - 2026-10-31

### Added

- Configure `requiredMessages` per string field to replace the generic required message without rebuilding the schema. Field feedback, path feedback and invalid submission messages use the same wording; explicit schema messages keep precedence.

## 0.9.0 - 2026-10-30

### Added

- Forms without application service requirements can omit `runtime` and use an empty atom runtime. Handlers, advisory checks and schema decoding that require application services still need a matching runtime.

### Breaking

- `Config` is a conditional type so service requirements determine whether `runtime` is required. Extend generic configurations with an intersection type instead of an interface that extends `Config`.

## 0.8.0 - 2026-10-30

### Fixed

- Work Board reads draft timestamps and expiry through its form client’s runtime Clock.

### Breaking

- Persisted drafts require a `now: () => number` callback in core forms, `usePersistedDraft`, `useEditor` and `useCreate`. Capture `Clock.Clock` in the application’s Effect setup and pass `now: () => clock.currentTimeMillisUnsafe()` so timestamps and expiry follow that clock, including TestClock in stories.
- Form no longer exports the identity cast helpers `holder`, `fieldOf`, `choicesOf` or `checkOf` from `shape.ts`, or `keySelector` from `paths.ts`. Use declared reference, field, check and selector types directly; get field refs and choices through the form’s typed `field` and `choices` methods.

## 0.7.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.7.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-form` to `@shivaedev/form`. Change dependency declarations and imports from `@shivaedev/effect-form/...` to `@shivaedev/form/...`; module paths inside the package are unchanged.

## 0.6.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.6.1 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

## 0.6.0 - 2026-10-21

### Breaking

- Rename `make` to `form` in `@shivaedev/effect-form/form.ts`; change the named import and calls from `make` to `form`.
- Move `emptyAsNull` from `@shivaedev/effect-form/optional.ts` to `@shivaedev/effect-form/emptyAsNull.ts`; change the import path and keep the `emptyAsNull` name.
- Move `statusOf` from `@shivaedev/effect-form/status.ts` to `@shivaedev/effect-form/statusOf.ts`; change the import path and keep the `statusOf` name.

## 0.5.0 - 2026-10-18

### Fixed

- Keep form and React hook type inference consistent when TypeScript enables the `source` condition by resolving private type aliases to the same declarations as public imports.

### Breaking

- Every module's import path is now its path under `src/`. The React entry moves from `react.ts` to `client/react.ts`.

## 0.4.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/atom-react` 4.0.4 alongside it.

## 0.3.0 - 2026-10-13

### Added

- Opt-in `Config.persistedDraft` stores encoded input and its baseline under an application key, bounded by age and size, while storage failures leave editing usable. Reload and refresh preserve edits, revert and successful submission clear accepted input, and later edits remain persisted.
- `persistence.ts` exports `PersistedDraftConfig`, `DraftStorage`, `Persistence` and `persistence`; `draftSession.ts` exports `DraftSession` and `draftSession`. React exports `usePersistedDraft`, `BrowserDraftConfig` and `DraftSessionContext` to bind browser storage and session ownership.

## 0.2.1 - 2026-10-12

### Added

- `submitter.fail` accepts nested path tuples, and `errorAt` shows typed handler rejections beside Schema messages for individual array elements.
- Optional typed `arrayKeys` selectors keep element rejections with their keys through insertion, removal and reorder, including late save responses. Changed or removed inputs discard their rejection; arrays without selectors use index paths.
- `Form.errorAt(path)` reads nested Schema feedback beneath a top-level field, including individual array entries, without adding nested field state. Top-level touch/submission controls visibility; `error(name)` retains aggregated Schema, handler and advisory messages. `messageAtPath(issue, path)` selects the first Schema message at or beneath a path; `schemaFeedback(decoded)` adapts a decoded result atom to aggregated and nested messages.

### Changed

- Document the package's purpose, form model, examples, API and boundaries; publish the README and `docs/` while keeping agent guidance out of the package.
- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-form`: `@shivaedev/effect-form/form.ts` (`make`), `@shivaedev/effect-form/messages.ts` (`FieldMessages`), `@shivaedev/effect-form/optional.ts` (`emptyAsNull`), `@shivaedev/effect-form/shape.ts` (`Checks`, `Config`, `Decoded`, `Encoded`, `Fields`, `Form`, `Name`, `Services`, `Submitter`, `FieldFailure`, `Invalid`)
  - `@shivaedev/effect-form/react`: `@shivaedev/effect-form/react.ts`

## 0.1.2 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Consolidate duplicate test cases around observable package behavior.

- Validate packed consumers and executable bins through the shared workspace gate.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.1 - 2026-09-26

### Changed

- Pin the `react` peer dependency to exactly 19.2.8, the version the package is
  tested against, instead of `^19.2.8`.

## 0.1.0 - 2026-09-26

### Added

- Extract schema-derived form state, submission, field messages, draft
  preservation, and optional React hooks into a reusable package.
- Merge received values per field: untouched fields adopt refreshed server
  values while edited fields keep local input.
- Keep a refresh received during an in-flight save as the baseline instead of
  replacing it with the older submitted values.
- Show an async check message only while the field still holds the value it was
  computed for.
- Clear optional field values and notify subscribers when a received or reverted
  baseline omits the field.
- Allow submit handlers to use the native atom runtime's scope, registry, and
  reactivity services.
