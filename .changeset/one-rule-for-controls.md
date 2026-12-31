---
"@shivaedev/kit": minor
"@shivaedev/client": minor
"@shivaedev/account": minor
"@shivaedev/form": patch
"@shivaedev/admin": patch
"@shivaedev/table": patch
---

### Breaking

- `@shivaedev/kit`: Every control is `Control(h, words, options, contents)`. The words moved out of the options and the children: `Button(h).children("Save")` is `Button(h, "Save")`, `IconButton(h, { label: "Delete" }).children(TrashIcon(h))` is `IconButton(h, "Delete", { icon: TrashIcon })`, `Card(h, { title: "Price" })` is `Card(h, "Price")`, and `Badge`, `ButtonLink`, `EmptyState`, `Failure`, `Loading` and `Notice` take theirs in the same place.
- `@shivaedev/kit`: `Input`, `Textarea` and `Select` bring their own label, hint and error, so `Field(h, { control: Input(h), error, label: "Title", name: "title" })` is `Input(h, "Title", { error })`. `Field` and `Group` are left for a control of your own. `DrawnField` and `fieldAttributes` are gone.
- `@shivaedev/kit`: `Choices` and `Select` take their values as pairs, such as `Choices(h, "Show", [["day", "Day"], ["week", "Week"]], { onPick, value })`. For a group in which a person takes several, put `Choice`s into a `Group`.
- `@shivaedev/kit`: `Confirm` is the option `asks` of the control that starts it, and `runs` and `onDone` take the place of the messages and the state around it: `Button(h, "Delete", { asks: { description, title }, onDone, runs })`. A button that runs is busy by itself.
- `@shivaedev/kit`: `Dialog(h, title, { button }, (close) => contents)` opens from its button and keeps by itself whether it is open. Without `button` it takes `onClose`, and the page draws it only while it is open. `open`, `busy` and `children` are gone. `Sheet` is the same `Dialog`, with `from: "left"` for a menu of pages.
- `@shivaedev/kit`: `Menu(h, { button }, items)` holds `Button`, `ButtonLink`, `Checkbox`, `Dialog` and `h.hr` instead of `sections` with items of their own.
- `@shivaedev/kit`: `Settings`, `SettingsGroup`, `SettingsRow` and `SettingsNote` are `List`, `ListRow` and `ListLink`. `Tabs` is `Choices`, with what it shows below it. `Tooltip` is the name of an `IconButton` or the words of `disabled`; more to read is a `Popover`. `Actions` is `Row`. `Skeleton` is `Loading`.
- `@shivaedev/client`: `Send` from `ui/Send.ts` is `SendCommand` from `ui/SendCommand.ts`. Only code that reads commands by their tag names it.
- `@shivaedev/client`: `SignOut` fails with `StillSignedIn`, which has a `message`, instead of the bare error of the session.
- `@shivaedev/account`: `SignOutButton` is gone. Write `Button(h, "Sign out", { runs: SignOut.make({}) })`, with `SignOut` from `@shivaedev/client/ui/SignOut.ts`.

### Added

- `@shivaedev/kit`: `Button`, `IconButton`, `ListRow`, `Switch` and `Checkbox` take `asks`, `runs`, `onDone` and `disabled`. They ask first, wait, ignore a second press, and say what went wrong. `disabled` also takes the words that say why.
- `@shivaedev/kit`: `Popover` opens beside its button and leaves the page usable, and `Meter` shows how much of something is reached.
- `@shivaedev/client`: `send(command, input)` gives a control of `@shivaedev/kit` a contract's command to run.

### Changed

- `@shivaedev/form`: The fields are drawn with the new controls of `@shivaedev/kit`, so load the `kit.css` of the same version.
- `@shivaedev/admin`: A question about a person, a session or a job stays open and says what went wrong when its command fails.

### Fixed

- `@shivaedev/table`: A question or a dialog that is open in a table stays when the row above it goes.
