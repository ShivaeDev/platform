# @shivaedev/kit

Buttons, fields, dialogs, menus and lists for an app on [Effect UI](https://effect.website). They work with a keyboard, a finger and a screen reader, in light and dark, and they take their colors from your page. Use them before you draw a control of your own.

```ts
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";

function householdRow<M>(h: Html.H<M>, { id, name }: Household) {
	return Dialog(h, "Household", { button: ListRow(h, name).key(id) }, (close) => [
		EditHousehold(h, { id, name, onDone: close }),
		Button(h, "Leave household", {
			asks: { description: "To come back you need a new invitation.", title: "Leave the household?" },
			onDone: close,
			runs: send(api.household.leave, { id }),
			variant: "ghost",
		}),
	]);
}
```

Every control has its own file, named after it, and all are written the same way: `Control(h, words, options, contents)`.

- **The words** are what somebody reads or hears, so a button with only an icon and a dialog have them too.
- **The options** are what the kit has to know: the look, an icon, what a press runs.
- **The contents** of what opens are a function that gets `close`. What is always there takes `.children(…)`.
- **You chain what the element itself has:** `.on`, `.value`, `.checked`, `.attr`, `.class`, `.key`. A control returns its `<button>`, its `<input>` or its box, also when a dialog opens from it.

A `hint`, an icon and a child may be `false`, `null` or `undefined`, and are then left out: `icon: pinned && PinIcon`. Every icon of Lucide is in `@shivaedev/icon`, such as `import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts"`.

## Say what a press does

A press sends a message, or it runs a command. In a page, a message is what `set(…)` and `goTo(…)` make:

```ts
Button(h, "Rename").on("click", set({ renames: true }));
Button(h, "Archive", { onDone: goTo(AppRoute.NotesPage.href()), runs: send(api.notes.archive, { id }) });
Button(h, "Delete", {
	asks: { description: "It is gone for good.", title: "Delete the note?" },
	runs: send(api.notes.remove, { id }),
	variant: "destructive",
});
```

- **`runs`** runs a command. The button waits for the answer, ignores a second press and says what went wrong, so you draw no failure. `onDone` is the message for afterwards, or a function that makes one from the answer. [`send`](https://github.com/ShivaeDev/platform/tree/main/packages/client#send-a-command) also tells that it worked, and offers an Undo.
- **`asks`** asks first. Its yes is red; `destructive: false` is for what is not lost, such as a consent or a price. A `destructive` control has to answer `asks`, and `asks: false` says that it needs no question.
- **`disabled`** is a condition, or the words that say why: `disabled: title === "" && "Give it a title first"`. A press then shows the words.

A box or a choice that saves at once gets what it is to become, moves at once, and moves back when the command fails:

```ts
Switch(h, "Mail me", { runs: (on) => send(api.mail.set, { on }) }).checked(settings.mail);
Select(
	h,
	"Sound",
	[
		["bell", "Bell"],
		["quiet", "Quiet"],
	],
	{ runs: (sound) => send(api.sound.set, { sound }), value: settings.sound },
);
```

One that only tells the page is `Checkbox(h, "Mail me").checked(on).on("change", ({ checked }) => set({ on: checked }))`, and `onPick: (sound) => set({ sound })` for a choice.

A `Button` inside a form of your own sends it only with `.attr("type", "submit")`. What a person fills in and saves is better a [`form`](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme), which draws these fields and keeps what was typed.

## Open something

```ts
Dialog(h, "Paste plans", { button: Button(h, "Paste"), description: "Nothing is replaced." }, (close) => PasteForm(h, { onDone: close }));
open !== null && Dialog(h, open.title, { onClose: set({ open: null }) }, () => h.p(open.body));
```

Give a dialog the **`button`** that opens it, and nobody has to remember that it is open. **`onClose`** is for a dialog that the page opens: the page draws it for as long as it is open, and closes it itself. `close` is a message, for a button or for `onDone`. The second thing that the contents get, `closeAnd(set({ picked: id }))`, closes and also tells the page. While something inside saves, nothing closes the dialog.

`from: "left"` is for a menu of pages. `Popover` opens beside its button and leaves the page usable, for a help text or a few settings.

A `Menu` holds `Button`, `ButtonLink`, `Checkbox`, `Dialog` and `h.hr`, in a list:

```ts
Menu(h, { button: IconButton(h, "More", { icon: EllipsisIcon }) }, [
	Dialog(h, "Rename the note", { button: Button(h, "Rename") }, (close) => RenameNote(h, { ...note, onDone: close })),
	h.hr,
	Button(h, "Delete", { asks, icon: TrashIcon, runs: send(api.notes.remove, { id }), variant: "destructive" }),
]);
```

## Lists and cards

```ts
List(h, "Account", { description: "Only you see this." }).children(
	Dialog(h, "Email", { button: ListRow(h, "Email", { value: email }) }, (close) => EmailForm(h, { onDone: close })),
	Switch(h, "Mail me", { hint: "Once a week", runs: (on) => send(api.mail.set, { on }) }).checked(settings.mail),
	ListLink(h, "Privacy", { href: "/privacy" }),
);
```

`List` holds rows that somebody presses, switches or reads, and `Card(h, title, { action, description })` anything else. A row to read with buttons of its own is `ListItem(h, "Milk").children(Button(h, "Bring back"))`, which says "Milk" before the button to somebody who cannot see the row. It takes a `hint`, an `icon` and a `value`, like `ListRow`. For rows of data with columns, use [`table`](https://github.com/ShivaeDev/platform/tree/main/packages/table#readme).

Give each row a key, which is text: ``h.li.key(`${id}`)``. Where nothing in a row tells its buttons from those of the next, neither their words nor an id in their command, give the button one too, or an open dialog can move to another row. Two with the same key in one place stop the page, so take an id or the place in the list, and no words or numbers that can come twice.

A dialog is known by its title and the words of its button. Where both hold a name that can change, as in ``Dialog(h, list.name, { button: IconButton(h, `${list.name}, options`, …) }, …)``, give the button `.key(list.id)`, or the open dialog closes when somebody else renames the list.

Rows that somebody puts in order are a `SortableList`. Your own data goes in, and `runs` or `onPick` gets all of it back in the new order. Send the whole order, because several quick moves are saved as one:

```ts
SortableList(
	h,
	"Exercises",
	plan.exercises,
	{
		id: ({ id }) => id,
		name: ({ name }) => name,
		runs: (sorted) => send(api.plans.sort, { exerciseIds: sorted.map(({ id }) => id), id: plan.id }),
	},
	({ name, sets }, at) => h.span(`${at + 1}. ${name}, ${sets} sets`),
);
```

## All controls

| For                      | Controls                                                                                                                                                                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pressing                 | `Button`, `IconButton`, `ButtonLink` for a link that looks like one, `IconLink` for one with only an icon, `CopyButton(h, "Copy", { text })`                                                                                                                                                   |
| Typing                   | `Input`, `Textarea`, and `InputBox` for the box without its label                                                                                                                                                                                                                              |
| Choosing                 | `Checkbox`, `Switch`, `Choices` for one of a few as a bar, `Select` for one of many, `Combobox` for one or several of so many that somebody types to find it. Choices are pairs, `[value, words]`, and `[null, "All"]` is the choice for none. [Chips](#chips) for several of a few.           |
| Opening                  | `Dialog`, `Popover`, `Menu`, `Details` for a row that opens on the spot                                                                                                                                                                                                                        |
| Rows and boxes           | `List` with `ListRow`, `ListLink` and `ListItem`, `SortableList`, `Card`                                                                                                                                                                                                                       |
| Saying something         | `Notice` with a `tone`, `Badge`, `EmptyState`, whose children are what somebody can do about it, `Loading`, `Failure`                                                                                                                                                                          |
| Numbers, facts and times | `Figures(h, [["Notes", 12]])`, `Facts(h, [["Added", Timestamp(h, at)]])`, `Meter(h, "Watched", { max: 12, says: "7 of 12", value: 7 })`, `Timestamp` for the day and the time, `Ago` for "5 minutes ago", which counts on. A year or an order number in `Figures` is text, or it gets a comma. |
| Putting things in place  | `Stack(h)` for a column with the space between fields, `Row(h)` for things side by side while they fit                                                                                                                                                                                         |
| A phone                  | [`TabBar`, `Recording`, `BarcodeScanner`](https://github.com/ShivaeDev/platform/blob/main/packages/kit/docs/phone.md)                                                                                                                                                                          |

`label: "hidden"` on a field keeps its words for a screen reader alone. Choices that you make with `map` and put behind another one need `as const` on each pair: `[[null, "No item"], ...items.map(({ slug, title }) => [slug, title] as const)]`.

## Chips

Choices that flow over several lines, and choices of which several count, are `Choice` in a `Group`. Write no `aria-pressed` and no look for "on":

```ts
Group(h, "Days").children(
	DAYS.map((day) =>
		Choice(h, day, { group: "days", many: true })
			.key(day)
			.checked(days.includes(day))
			.on("change", ({ checked }) => set({ days: (before) => (checked ? [...before, day] : before.filter((each) => each !== day)) })),
	),
);
```

Each group on a page needs a `group` of its own, such as `` `days-${id}` `` in a list. Where only one counts, leave out `many` and say `one: true` to the group. Where a second press takes that one back, keep `many` and change `set({ day: checked ? day : null })`. `looks` draws something in place of the words, such as a color. In a `form`, a field with such a schema draws them by itself. What saves at once is a [`Checkbox` or a `Button` with `runs`](#say-what-a-press-does).

## Set it up

The colors are variables in your `main.css`, named as shadcn names them, such as `--background`, `--card` and `--primary`, for light and dark with `light-dark(…)`. Keep all of those in [`main.css` of the starter](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/client/main.css), because a control whose color is missing is drawn without it. The page is dark where its `color-scheme` is dark. `--kit-radius` rounds the corners.

You don't need Tailwind. With it, a class that you chain onto a control wins over the kit's look: `Button(h).class("w-full")`.
