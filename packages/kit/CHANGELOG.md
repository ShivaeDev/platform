# Changelog

## 0.11.0 - 2027-01-02

### Added

- A page that names no colors gets a gray of the browser's own, and the words on `--primary` are black or white where you don't say `--primary-foreground`.

### Fixed

- In a built page without a `color-scheme` in its CSS, a button no longer loses its color under the mouse.

## 0.10.2 - 2027-01-02

### Changed

- On a screen narrower than 40rem notices stand over the page's header, just below the clock, instead of below the header. What stands right under your header stays free, and your app no longer has to know how high its header is: delete a rule of yours that moves `.kit-notices` below it.

### Fixed

- Once one of two choices of the same name is picked in a `Combobox`, the field shows the text that tells them apart.
- A `Textarea` no longer grows out of its form sideways when somebody pastes a long link.

## 0.10.1 - 2027-01-02

### Changed

- Release with updated workspace dependencies.

## 0.10.0 - 2027-01-02

### Added

- `DaysPicker(h, "Days to show", { onPick, today, value })` is the same calendar without a form, and `Datestamp` also writes a span of days, "Jan 12 – 15, 2027".

### Changed

- `Failure` says "Try again" on its button where it said "Retry", unless it gets a `retryLabel`.
- A main button under the mouse gets darker on a light page and lighter on a dark one, so its words stay readable. A nearly black or nearly white one goes the other way, as before.

### Fixed

- A control keeps the words of a refusal alive for a moment, for `send` to tell them elsewhere.

### Breaking

- On a screen narrower than 40rem notices stand at the top, below the header, and at the edge while a dialog is open. If your CSS moves `.kit-notices`, set both ends, `inset-block: auto 5rem` instead of `inset-block-end: 5rem`, or it stretches over the page. If your header has two rows on a phone, set `inset-block: calc(var(--safe-top) + 7rem) auto` there.

## 0.9.0 - 2027-01-01

### Added

- `Datestamp(h, at)` shows a date without its time, in the same words as `Ago` after a week. It takes a moment or a `Day` of `@shivaedev/identity`, and a `Day` is the same date in every time zone.

## 0.8.1 - 2027-01-01

### Fixed

- The README says that two rows with the same key stop the page, and what to take for a key.
- who presses quickly through a row of controls loses no press. A second press within a third of a second was dropped also when it was on a neighbour that had stood there all along. It is still dropped where the first press removed a row or opened a dialog or a menu.
- a `Stack` in a dialog or a card no longer grows wider than it when something in the stack scrolls sideways.
- Deleting something that leads to another page no longer puts the focus into a field there, which opened the keyboard on a phone.
- A pressed button and the current tab stand out when the system forces its own colors.

## 0.8.0 - 2027-01-01

### Added

- `.kit-notices` and `.kit-notice` are the corner with the notices and one of them, for your CSS. `data-type` on a notice is `"success"`, `"failure"`, `"news"` or `"newVersion"`, and `--kit-notice-stays` is the time until it goes, while that time runs.

### Fixed

- `Failure` is read out again when another try fails with the same words.
- a `Button` keeps an `aria-disabled` that the page sets on it.

## 0.7.2 - 2027-01-01

### Fixed

- The README says when a dialog's button needs a key, so that the dialog stays open while somebody else renames what it is about.
- The question whose text to save stays in sight at the bottom of the window while its form is longer than that.

## 0.7.1 - 2027-01-01

### Fixed

- The `value` of a list row stays on the right when the words beside it are long. It dropped below them, so a column of amounts no longer lined up.
- The button that adds a photo fills its whole tile in a dialog too.

## 0.7.0 - 2027-01-01

### Added

- `Choice` takes `looks`, which stands in place of its words.
- `IconLink(h, "Search", { href: "/search", icon: SearchIcon })` is a link that shows only an icon. A screen reader and a resting mouse get its words.
- `BarcodeScanner` reads the barcode of a product through the camera. Safari and most computers need `zxing-wasm` beside it.
- `ListItem` takes a `hint`, an `icon` and a `value`, like `ListRow`.

### Fixed

- A button with only an icon is as tall as the field beside it, such as Send beside a message.
- In Safari, a dialog that closes gives the focus back to the button that opened it, also from inside another dialog or a popover.
- On an iPhone, a date and a time beside each other fit their row and are as high as the other fields. In Safari on a Mac, an empty one is grey and no longer looks filled in with today.
- On an iPhone, a form with `Choices` no longer jumps at the first tap, which then hit the button below the one that was meant.
- In Safari, `Choices` in a `List` stands in its row like the others, without a grey strip above it.
- A `Checkbox` or `Switch` whose hint is `false` or `null` no longer writes that word below it.
- The close button of a dialog that opens inside a sheet from the left stands where it does in any other dialog.
- `Dialog` with `onClose` no longer offers methods such as `class` in its type, because it draws no element of its own.
- A menu from the left that is longer than the screen can be scrolled.

## 0.6.0 - 2027-01-01

### Added

- `Recording` listens to somebody for as long as it is on the page and gives what was said to your buttons, and `Recorded` is its schema for a contract.
- `Ago` says how long ago something was and counts on. The `value` of a `ListRow` and a `ListLink` takes it.
- `TabBar` is the bottom bar of a phone. It holds links and buttons with an icon, words and perhaps a `Badge`, whose new variant `dot` shows no words.
- `Checkbox` and `Switch` take an `icon`, as a `ListRow` does.
- `SortableList` lets somebody put rows in order with a finger, a mouse or the keyboard, and saves the new order.
- `Combobox` finds one or several of very many by typing.
- `CopyButton` copies a text and, where the browser refuses, shows it to copy by hand.
- `Details` is a row that opens on the spot.

### Fixed

- The browser takes over the kit's buttons and boxes as the server drew them. `vite build` warned before that `Holder` "doesn't encode as JSON", and the browser then built each of them again.
- A `Button` in a `List` is a row with its words in the middle. In a dark app its words were dark on dark.
- A `Button` in a `Card` is as wide as its words, as it is everywhere else.
- Two controls of different kinds with the same words side by side, such as a button and its help, no longer leave the page empty.

## 0.5.0 - 2027-01-01

### Added

- `Figures`, `Facts` and `Timestamp` show numbers, what is known about one thing, and times. `ListItem(h, name)` is a row with buttons.
- A `Select` in a `List` is a row.

### Changed

- `onDone` arrives in a page or a part of client also when the control has gone by then.

### Fixed

- In a `List` the box of a `Checkbox` stands in front of its words, and a name that takes two lines no longer runs into its hint.
- A `Switch` with a hint in a `List` is written as large as one without.
- What a button, a switch or a box in a row of a `List` could not do stands below the row, and no longer squeezes its words into a narrow column.
- A dialog closes while a photo in it is still loading.

## 0.4.0 - 2026-12-31

### Added

- `Button`, `IconButton`, `ListRow`, `Switch` and `Checkbox` take `asks`, `runs`, `onDone` and `disabled`. They ask first, wait, ignore a second press, and say what went wrong. `disabled` also takes the words that say why.
- `Popover` opens beside its button and leaves the page usable, and `Meter` shows how much of something is reached.

### Changed

- Every variable that `kit.css` sets for itself starts with `--kit-`, so an app's own `--ink` or `--line` no longer changes a control.
- A `Popover` grows up to 24rem wide instead of 20rem.

### Fixed

- A `Dialog` or a `Popover` closes once somebody follows a link in it.
- A page for visitors with a button or a dialog that needs somebody signed in does not compile, and neither does one that needs a contract the app has not named.

### Breaking

- Every control is `Control(h, words, options, contents)`. The words moved out of the options and the children: `Button(h).children("Save")` is `Button(h, "Save")`, `IconButton(h, { label: "Delete" }).children(TrashIcon(h))` is `IconButton(h, "Delete", { icon: TrashIcon })`, `Card(h, { title: "Price" })` is `Card(h, "Price")`, and `Badge`, `ButtonLink`, `EmptyState`, `Failure`, `Loading` and `Notice` take theirs in the same place.
- `Input`, `Textarea` and `Select` bring their own label, hint and error, so `Field(h, { control: Input(h), error, label: "Title", name: "title" })` is `Input(h, "Title", { error })`. `Field` and `Group` are left for a control of your own. `DrawnField` and `fieldAttributes` are gone.
- `Choices` and `Select` take their values as pairs, such as `Choices(h, "Show", [["day", "Day"], ["week", "Week"]], { onPick, value })`. For a group in which a person takes several, put `Choice`s into a `Group`.
- `Confirm` is the option `asks` of the control that starts it, and `runs` and `onDone` take the place of the messages and the state around it: `Button(h, "Delete", { asks: { description, title }, onDone, runs })`. A button that runs is busy by itself.
- `Dialog(h, title, { button }, (close) => contents)` opens from its button and keeps by itself whether it is open. Without `button` it takes `onClose`, and the page draws it only while it is open. `open`, `busy` and `children` are gone. `Sheet` is the same `Dialog`, with `from: "left"` for a menu of pages.
- `Menu(h, { button }, items)` holds `Button`, `ButtonLink`, `Checkbox`, `Dialog` and `h.hr` instead of `sections` with items of their own.
- `Settings`, `SettingsGroup`, `SettingsRow` and `SettingsNote` are `List`, `ListRow` and `ListLink`. `Tabs` is `Choices`, with what it shows below it. `Tooltip` is the name of an `IconButton` or the words of `disabled`; more to read is a `Popover`. `Actions` is `Row`. `Skeleton` is `Loading`.

## 0.3.0 - 2026-12-31

### Added

- `SettingsRow` takes `destructive`, which draws its words in red.

## 0.2.0 - 2026-12-31

### Added

- `Settings`, `SettingsGroup`, `SettingsRow` and `SettingsNote` draw a page of settings.
- `Stack` and `Row` lay out fields below and beside each other.
- The controls of a page for Effect UI: `Button`, `ButtonLink`, `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Choice`, `Choices`, `Field`, `Card`, `Badge`, `Notice` and `Skeleton`. Load their looks with `@import "@shivaedev/kit/kit.css"`.
- `Dialog`, `Sheet`, `Confirm`, `Menu`, `Tabs` and `Actions` for Effect UI. Escape and Android's back close what is open, and the focus returns to where it was.
- `EmptyState`, `Failure` and `Loading` say why nothing is there, for a part of a page or, with `whole`, for all of it.
- `Tooltip` says more about a button to a mouse, to the keyboard and to a screen reader. It returns the button, so that can still open a menu.

## 0.1.0 - 2026-12-31

### Added

- The name, without code yet. It will hold the buttons, fields, dialogs, sheets and notices of an app on Effect UI.
