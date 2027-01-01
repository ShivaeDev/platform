# @shivaedev/kit

Buttons, fields, dialogs, menus and lists for an app on [Effect UI](https://effect.website). They work with a keyboard, a finger and a screen reader, in light and dark, and they take their colors from your page.

```ts
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";

function householdRow<M>(h: Html.H<M>, { id, name }: Household) {
	return Dialog(h, "Household", { button: ListRow(h, name).key(id) }, (close) => [
		EditHousehold(h, { onEmit: { Saved: () => close }, props: { id, name } }),
		Button(h, "Leave household", {
			asks: { description: "To come back you need a new invitation.", title: "Leave the household?" },
			onDone: close,
			runs: send(api.household.leave, { id }),
			variant: "ghost",
		}),
	]);
}
```

Every control has its own file, named after it. An icon is `import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts"`, for every icon of Lucide.

## The one rule

`Control(h, words, options, contents)`, and then what every element of Effect UI has.

1. **Words come second.** They are what somebody reads or hears. A button with only an icon, a bar and a dialog have them too, so nothing is without a name. A mouse that rests on an `IconButton` shows them.
2. **Options say what the kit has to know:** the look, an icon, what a press runs.
3. **Contents come last.** What opens is a function that gets `close`. What is always there takes `.children(...)`.
4. **You chain what the element itself has:** `.on`, `.value`, `.checked`, `.attr`, `.class`, `.key`. A control returns its `<button>`, its `<input>` or its box, also when a menu or a dialog opens from it.

Words that may be missing, an icon and a child may be `false`, `null` or `undefined`, and then they are left out: `hint: note.text`, `icon: pinned && PinIcon`.

## Say what a press does

A press sends a message, or it runs a command:

```ts
Button(h, "Rename").on("click", Message.Renaming());
Button(h, "Archive", { onDone: Message.Archived(), runs: send(api.notes.archive, { id }) });
Button(h, "Delete", {
	asks: { description: "It is gone for good.", title: "Delete the note?" },
	runs: send(api.notes.remove, { id }),
	variant: "destructive",
});
```

- **`runs`** runs a command. The button waits for the answer and ignores a second press. `onDone` is the message for afterwards, or a function that makes one from the answer. It does not arrive when the button left the page before the answer.
- **`asks`** asks first, also before the message of `.on("click")`. The button that says yes repeats the words of the control unless you give `confirm`, and the way back says "Cancel" unless you give `cancel`. The yes is red. `destructive: false` is for what is not lost, such as a consent or a price. `asks: warns && { … }` asks only sometimes.
- A control with `variant: "destructive"` that `runs` has to answer `asks`. `asks: false` says that it needs no question.
- **`disabled`** is a condition, or the words that say why: `disabled: title === "" && "Give it a title first"`. The button keeps the focus and a press shows the words.
- A control that `runs` takes no `.on("click")` and opens nothing: neither compiles.

Nobody has to draw a failure. A question stays open and says what went wrong. Without a question the words stand below the control, or in the corner of the page where Retry helps or the control has gone. `send(command, input, { says: () => ({ message: "Copied" }) })` tells in the corner that it worked.

`Button`, `IconButton`, `ListRow`, `Switch` and `Checkbox` all take these four. A box that saves at once gets what it is to become:

```ts
Switch(h, "Mail me", { runs: (on) => send(api.mail.set, { on }) }).checked(settings.mail);
```

It moves at once, and moves back when the command fails. `Choices` and `Select` do the same: `runs: (picked) => send(api.sound.set, { picked })` in the place of `onPick`. A box that only tells the page is `Checkbox(h, "Mail me").checked(on).on("change", ({ checked }) => Message.Mailed({ on: checked }))`.

## Open something

```ts
Dialog(h, "Paste plans", { button: Button(h, "Paste"), description: "Nothing is replaced." }, (close) => [ … ]);
model.rating !== null && Dialog(h, "How was it?", { onClose: Message.Closed() }, (close) => [ … ]);
```

- **`button`** opens it, and nobody has to remember that it is open. The button may be a `Button`, an `IconButton`, a `ListRow` or one of your own.
- **`onClose`** is for a dialog that the page opens. The page draws it for as long as it is open.
- `close` is a message. Chain it onto a button, or return it from `onEmit` and `onDone`. `closeAnd(Message.Picked({ id }))`, the second thing that the contents get, closes and also tells the page. What the page opened it closes itself, in the update of that message.
- While something inside it saves, nothing closes it, because what was typed would be gone.
- It comes up from the bottom of a phone and stands in the middle of a computer. `from: "left"` is for a menu of pages. A link in it closes it.

`Popover(h, title, { button, description }, (close, closeAnd) => …)` opens beside its button and leaves the page usable: a help text, a few settings. It too stays while something inside it saves.

A menu holds `Button`, `ButtonLink`, `Checkbox`, `Dialog` and `h.hr`, in a list. A press on a `Button` closes it, and a `Checkbox` leaves it open for the next one. A `Dialog` opens from an item as it does from a button.

```ts
Menu(h, { button: IconButton(h, "More", { icon: EllipsisIcon }) }, [
	Checkbox(h, "Pinned").checked(note.pinned).on("change", Message.Pinned()),
	Dialog(h, "Rename the note", { button: Button(h, "Rename") }, (close) => …),
	Button(h, "Delete", { asks, icon: TrashIcon, runs: send(api.notes.remove, { id }), variant: "destructive" }),
	h.hr,
	ButtonLink(h, "Help", { href: "/help" }),
]);
```

## Rows of the same thing

The words of a control and the ids in its command or message tell it from the others, so most rows need nothing. What a dialog holds tells whose it is as well. Give each row Effect's own key, which is text: ``h.li.key(`${id}`)`` for an id that is a number, and where no control of a row has an id, its button too: ``Button(h, "Edit").key(`${id}`)``. A row that you draw through `h.lazy` and that holds a field has to be a component of its own.

## Lists and cards

```ts
List(h, "Account", { description: "Only you see this." }).children(
	Dialog(h, "Email", { button: ListRow(h, "Email", { value: "ada@app.test" }) }, (close) => …),
	Switch(h, "Mail me", { hint: "Once a week", runs: (on) => send(api.mail.set, { on }) }).checked(settings.mail),
	ListLink(h, "Privacy", { href: "/privacy" }),
	ListRow(h, "Delete account", { asks, runs: send(api.account.remove, {}), variant: "destructive" }),
);
Card(h, "Flaky tests", { action: Button(h, "Refresh"), description: "This week" }).children( … );
```

`List` holds rows that somebody presses or switches. A `Button` in it, such as "Show all", is a row with its words in the middle. `Card` holds anything else. Both are only the box when they have no title. A row with a button of its own beside it is `Row(h).children(ListRow(h, plan.name), IconButton(h, `Pin ${plan.name}`, { icon: PinIcon }))` in the list, and one to read is `ListItem(h, "Milk").children(Button(h, "Bring back"))`, which says "Milk" before the button to somebody who cannot see the row.

A row that opens on the spot is `Details`. It remembers by itself whether it is open, `.open(true)` opens it at first, and the browser finds the words in it:

```ts
Details(h, "Stack", { hint: "12 lines" }).children(h.pre(stack), CopyButton(h, "Copy stack", { text: stack }));
```

`.on("toggle", …)` tells the page. It also arrives once for a section that is open from the start.

`CopyButton` copies its `text`, says "Copied" for a moment, and shows the text, selected, where the browser refuses. `text` is also an Effect that makes it on the press: `CopyButton(h, "Copy all plans", { text: codeOf(plans) })`. It waits for it and says why it failed.

## Rows that somebody puts in order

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

Your own data goes in, and `runs` or `onPick` gets all of it back in the new order. Send the whole order, because several quick moves are saved as one. As with `Choices`, a saved order shows at once and goes back when the command fails.

- **`id`**, a string or a number, tells the rows apart, so nothing in a row needs a `.key`, and **`name`** is what a screen reader calls one.
- **The last function** draws one thing or a list of them, which stand side by side. The first takes the space that is left, so a number belongs into the words, as here. What belongs below each other goes into one `h.div`. `at` counts from 0. The kit adds the grip, for a finger, a mouse and the keyboard.
- **`disabled: running && "Pause to reorder"`** stops the grips alone and says why below the heading. What you draw in a row still works.
- **`action`** stands beside the heading, as in a `Card`, and **`label: "hidden"`** is for a page that says the title already.
- A divider is one of the rows, `[...order, "later", ...saved]`, and `row === "later"` tells it from the others. It has a grip as well: moved up, it puts more below itself.

## One of very many

`Combobox` takes what `Select` takes, and somebody types to find it. A third word beside a choice is shown and found too:

```ts
Combobox(h, "Item", [[null, "No item"], ...items.map(({ slug, title }) => [slug, title, slug] as const)], {
	onPick: (slug) => Message.Picked({ slug }),
	value: slug,
});
```

The `as const` keeps a value and its words a pair where a list is spread into another or stands in a constant of its own. `value` may be any `string` that the server stored.

The `as const` is for choices that you make with `map` and put behind another one. Somebody who types a name to its end and leaves the field has picked it, and who empties the field has picked `null` where that is a choice. Where `value` is a list, somebody picks several, and `onPick` or `runs` gets the whole list. A chosen one that is no longer among the choices is shown by its value until somebody takes it away.

## The bottom bar

`TabBar` is the bar of a phone. It holds links and buttons, each with its icon, its words and perhaps a `Badge`:

```ts
TabBar(h, "Sections").children(
	pageLink(h, AppRoute.TodayPage).children(CalendarIcon(h), "Today"),
	Dialog(h, "Log", { button: IconButton(h, "Log or ask", { icon: PlusIcon }) }, (close) => LogForm(h, { onEmit: { Saved: () => close } })),
	pageLink(h, AppRoute.ChatsPage, { current: AppRoute.isAnyOf(["MessagesPage"]) }).children(
		ChatIcon(h),
		"Chats",
		unread > 0 && Badge(h, `${unread}`),
	),
);
```

A link adds a step to go back to. A tab that only changes what the page shows is a button, and you say which one is open:

```ts
Button(h, "Matches", { icon: HeartIcon })
	.attr("aria-current", search.tab === "matches" ? "page" : undefined)
	.on("click", goTo(AppRoute.ListPage.href({ params, search: { tab: "matches" } })))
	.children(isNew && Badge(h, "New matches", { variant: "dot" })),
```

- It lies over the bottom of the screen wherever you put it. The page leaves room with `padding-bottom: var(--safe-bar-bottom)`, which the `body` of an app from `create-app` has.
- A `dot` shows no words, but a screen reader says them. Use numbers or dots in one bar, not both.
- While a query loads, the component that reads it is not on the page. Read the number for a badge with [`asResult`](https://github.com/ShivaeDev/platform/blob/main/packages/client/README.md), so that the bar always stands.
- At a computer hide it with a class of yours and draw another menu.
- In an installed app the phone draws it, once the app has [the `tabBar` part of `native`](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/tab-bar.md). Nothing changes in the page.

## Listen to somebody

`Recording` listens for as long as it is on the page, two minutes at most, so it belongs into a dialog. You draw the buttons:

```ts
Dialog(h, "Say it", { button: IconButton(h, "Speak", { icon: MicIcon }) }, (close, closeAnd) =>
	Recording(h, (recorded) => [
		Button(h, "Delete", { variant: "ghost" }).on("click", close),
		Button(h, "Send", {
			onDone: ({ text }) => closeAnd(Message.Said({ text })),
			runs: send(() => Effect.map(recorded, (said) => send(api.assistant.transcribe, said))),
		}),
	]),
);
```

`recorded` is an Effect that stops the microphone and gives what was said, and the same again for another try. The command takes `Recorded` from `@shivaedev/kit/Recorded.ts` as its payload.

- A tap beside the dialog, a swipe or the back of the phone does not close it, because nobody can say it all again. Its cross and your own buttons do.
- The phone does not lock itself while it listens.
- When a headset is unplugged it says so, and what it heard until then can still be sent.

In an installed app the declaration says [why it wants the microphone](https://github.com/ShivaeDev/platform/blob/main/packages/native/README.md#use-the-camera-and-the-microphone).

A story has no microphone: `yield* fakeMicrophone` from `@shivaedev/test-kits/ui/adapters/fakeMicrophone.ts` in its `create` gives it one that hears "two eggs". `allows(false)` is the person who says no, `isUnplugged()` the headset that goes, and `microphones()` counts those that listen.

## Scan a barcode

`BarcodeScanner` looks for the barcode of a product through the camera at the back, for as long as it is on the page. Its words tell what to do:

```ts
Dialog(h, "Scan barcode", { button: Button(h, "Scan", { icon: ScanBarcodeIcon }) }, (_close, closeAnd) => [
	BarcodeScanner(h, "Point the camera at the barcode on the package.", { onFound: (code) => closeAnd(Message.Scanned({ code })) }),
	BarcodeForm(h, {}),
]);
```

- The code is 8, 13 or 14 digits as text. An American code gets zeros in front up to 13 digits, also when it is printed with fewer, so treat a typed number the same way. Each code comes once, until another is seen. The camera closes when the scanner leaves the page.
- Without a camera or a yes to it, and when a call takes the camera, the scanner says so and offers another try. Put a field for the number beside it.
- Safari and most computers cannot read a barcode by themselves. Install `zxing-wasm`, which loads only there and only once somebody scans: `pnpm add zxing-wasm`.
- In an installed app the declaration says [why it wants the camera](https://github.com/ShivaeDev/platform/blob/main/packages/native/README.md#use-the-camera-and-the-microphone).

In a story `yield* fakeCamera` from `@shivaedev/test-kits/ui/adapters/fakeCamera.ts` is a camera, and `sees("5201054017395")` holds a product in front of it.

## Set it up

```sh
pnpm add @shivaedev/kit effect
```

Load the looks once and give your page its colors:

```css
@import "@shivaedev/kit/kit.css";

:root {
	color-scheme: light dark;
	--background: light-dark(#ffffff, #0a0a0a);
	--foreground: light-dark(#0a0a0a, #fafafa);
	--card: light-dark(#ffffff, #171717);
	--card-foreground: light-dark(#0a0a0a, #fafafa);
	--popover: light-dark(#ffffff, #171717);
	--popover-foreground: light-dark(#0a0a0a, #fafafa);
	--accent: light-dark(#f5f5f5, #262626);
	--accent-foreground: light-dark(#171717, #fafafa);
	--primary: light-dark(#171717, #fafafa);
	--primary-foreground: light-dark(#fafafa, #171717);
	--secondary: light-dark(#f5f5f5, #171717);
	--secondary-foreground: light-dark(#171717, #fafafa);
	--muted: light-dark(#f5f5f5, #171717);
	--muted-foreground: light-dark(#666666, #b3b3b3);
	--destructive: light-dark(#991b1b, #fca5a5);
	--border: light-dark(#d4d4d4, #404040);
	--input: light-dark(#d4d4d4, #333333);
	--ring: light-dark(#171717, #d4d4d4);
}
```

These are the names that shadcn uses, so an app that has them needs nothing new. The page is dark where its `color-scheme` is dark. `--kit-radius` rounds the corners, by half a `rem` unless you set it.

You don't need Tailwind. With it, a class that you chain onto a control wins over the kit's look: `Button(h).class("w-full")`.

## The controls

| Control                                                                                                                                                    | What you chain onto                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button(h, words, { icon, size: "sm", variant })`, `IconButton(h, words, { icon, … })`                                                                     | A `<button>`. `variant` is `"default"`, `"secondary"`, `"outline"`, `"ghost"` or `"destructive"`. It sends a form only with `.attr("type", "submit")`. |
| `ButtonLink(h, words, { href, icon, size, variant })`                                                                                                      | A link that looks like a button.                                                                                                                       |
| `Input(h, words, { hint, error, label })`, `Textarea`                                                                                                      | The control, inside its label, hint and error. `label: "hidden"` keeps the words for a screen reader, also on a `Select`.                              |
| `Checkbox(h, words, { hint, icon })`, `Switch(h, words, { hint, icon })`                                                                                   | The box, inside the label with its words.                                                                                                              |
| `Choices(h, words, [["day", "Day"], ["week", "Week"]], { value, onPick })`                                                                                 | One of several, as a bar. `[null, "All"]` is the choice for none. In a `List` it is a row, with its words and a `hint` before it.                      |
| `Select(h, words, [["ie", "Ireland"]], { value, onPick })`                                                                                                 | One of many, as a list that opens. `value: null` until somebody picked.                                                                                |
| `List(h, title)` with `ListRow(h, words, { value, hint, icon })` and `ListLink(h, words, { href })`                                                        | The box for the rows.                                                                                                                                  |
| `Details(h, words, { value, hint, icon })`                                                                                                                 | The `<details>`.                                                                                                                                       |
| `SortableList(h, title, values, { id, name, runs, disabled, action, label }, draw)`                                                                        | The box with its rows.                                                                                                                                 |
| `Combobox(h, words, [["ie", "Ireland", "Dublin"]], { value, onPick, hint, error, label })`                                                                 | Nothing. One or several of very many, which somebody finds by typing.                                                                                  |
| `CopyButton(h, words, { text, size, variant })`                                                                                                            | A `<button>`.                                                                                                                                          |
| `Card(h, title, { description, action })`                                                                                                                  | The box below its heading.                                                                                                                             |
| `Badge(h, words, { variant })`, `Notice(h, words, { tone })` with `"info"`, `"success"` or `"danger"`, `Loading(h, words)`, `Failure(h, words, { retry })` | What they say.                                                                                                                                         |
| `Meter(h, words, { value: 7, max: 12, says: "7 of 12" })`                                                                                                  | The bar. It has the color of its text. `label: "hidden"` hides what it `says` too.                                                                     |
| `Ago(h, at)`, `Timestamp(h, at)`                                                                                                                           | "5 minutes ago", which counts on, and after a week the date. The day and the time.                                                                     |
| `EmptyState(h, title, { description })`                                                                                                                    | The row for what somebody can do about it.                                                                                                             |

For what a person fills in and saves, use `form(command, view)` of `@shivaedev/form`. It draws these fields and keeps what was typed. For rows of data, use `table` of `@shivaedev/table`.

## Put things below and beside each other

`Stack(h)` is a column with the space between fields. `Row(h)` puts its children side by side for as long as they fit.
