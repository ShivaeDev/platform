# @shivaedev/kit

Buttons, fields, dialogs, menus and cards for an app on [Effect UI](https://effect.website). They work with a keyboard, a finger and a screen reader, in light and dark, and they take their colors from your page.

```ts
import { Button } from "@shivaedev/kit/Button.ts";
import { Field } from "@shivaedev/kit/Field.ts";
import { Input } from "@shivaedev/kit/Input.ts";

h.form.on("submit", Message.Saved()).children(
	Field(h, {
		control: Input(h)
			.value(model.title)
			.on("input", ({ value }) => Message.Typed({ title: value })),
		error: model.title === "" ? "A note needs a title" : undefined,
		label: "Title",
		name: "title",
	}),
	Button(h).attr("type", "submit").children("Save"),
);
```

A control is the element itself with a look, so everything you know from Effect UI chains onto it: `value`, `on`, `attr`, a class of your own or the part of a headless component. There is no second set of props to learn.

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

| Control                                          | What you chain onto                                                                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `Button(h, { variant, size })`                   | A `<button>`. It sends a form only with `.attr("type", "submit")`.                                                             |
| `ButtonLink(h, { variant, size })`               | A link that looks like a button.                                                                                               |
| `IconButton(h, { label })`                       | A button with only an [icon](https://github.com/ShivaeDev/platform/tree/main/packages/icon#readme). `label` says what it does. |
| `Input(h)`                                       | An `<input>`. A date, a time and a number are `.attr("type", "date")` and so on, with the phone's own picker.                  |
| `Textarea(h)`                                    | A `<textarea>` that grows with its text.                                                                                       |
| `Select(h)`                                      | A `<select>` with the phone's own list. Give it `h.option`s.                                                                   |
| `Checkbox(h, "Wrap it")`, `Switch(h, "Mail me")` | The box, inside the label with its words.                                                                                      |
| `Choice(h, { group, word })`                     | One option of a group, as a pill. `many: true` lets a person take several.                                                     |
| `Badge(h, { variant })`                          | A small word beside something.                                                                                                 |
| `Card(h, { title, description, action })`        | The box below the card's heading.                                                                                              |
| `Notice(h, { tone })`                            | News on the page. A `danger` interrupts a screen reader, the others wait.                                                      |
| `Skeleton(h)`                                    | A gray bar where something will appear.                                                                                        |

## Say what a field is for

`Field` puts a label, a hint and an error around a control and connects them for a screen reader. `name` tells the fields of one component apart. `labelHidden` keeps the label for screen readers only.

`Checkbox` and `Switch` bring their own label, so they take the rest themselves: `Checkbox(h, "Wrap it", { error, hint, name: "gift" })`.

Where a field has more than its control, `DrawnField` hands you the attributes that connect them:

```ts
DrawnField(h, {
	draw: (attributes) => h.div(Textarea(h).attrs(attributes), Button(h).children("Suggest")),
	label: "Note",
	name: "note",
});
```

`Choices` does the same for a group, and `joined` draws it as one bar:

```ts
Choices(h, { joined: true, label: "Show", name: "range" }).children(
	["Day", "Week"].map((word) =>
		Choice(h, { group: "range", word })
			.checked(model.range === word)
			.on("change", Message.Ranged({ range: word })),
	),
);
```

To group other controls, such as a date and a time, pass `many: true` and put them inside. To mark the one that is wrong, give it what `fieldAttributes(h, { error, name })` returns, with an `id` of its own and the `name` of the group.

## Put things below and beside each other

`Stack(h)` is a column with the space between the fields of a form, also on the form itself: `h.form.class("kit-stack")`. `Row(h)` puts its children side by side for as long as they fit, with the boxes of its fields in one line.

## Wait without losing the focus

A button that is `disabled` drops the focus of whoever pressed it. While something runs, use `aria-disabled` instead. It looks the same, and your `update` ignores the second press:

```ts
Button(h)
	.attr("aria-disabled", h.isRunning(SaveNote) ? "true" : undefined)
	.on("click", Message.Saved())
	.children("Save");
```

## Open something above the page

`Dialog`, `Sheet` and `Confirm` are open while your model says so, and tell you when the person wants them closed:

```ts
Dialog(h, {
	children: () => [
		Field(h, { control: title, label: "Title", name: "title" }),
		Actions(h).children(Button(h).on("click", Message.Saved()).children("Save")),
	],
	busy: h.isRunning(SaveNote),
	onClose: Message.Closed(),
	open: model.renaming,
	title: "Rename the note",
});
```

Escape, a press beside it and Android's back all ask to close it, and the focus returns to what opened it. While `busy`, nothing does. Two of a kind on one page each need a `key`.

- `Sheet` takes the same options and comes from the bottom, where a swipe closes it, or with `from: "left"` as a menu of pages.
- `Confirm` asks before something that cannot be undone. Its `description` says what happens, `confirm` is the word on the button, and the focus starts on Cancel. `error` says why it did not work.
- `Actions` is the row of buttons at the end. Put the one to press last: on a phone it stands on top.

`Menu` opens by itself, and its button is any button of yours:

```ts
Menu(h, {
	button: IconButton(h, { label: "More" }).children(EllipsisIcon(h)),
	sections: [
		{
			items: [
				{ label: "Rename", onPick: Message.Renaming() },
				{ checked: model.pinned, label: "Pinned", onPick: Message.Pinned() },
				{ href: "/help", label: "Help" },
			],
		},
		{ items: [{ destructive: true, icon: TrashIcon, label: "Delete", onPick: Message.Deleting() }] },
	],
});
```

`Tooltip` says more about a button to a mouse that rests on it, to whoever reaches it with the keyboard and to a screen reader:

```ts
Tooltip(h, {
	button: IconButton(h, { label: "Map" }).on("click", Message.Opened()).children(MapIcon(h)),
	words: "Every place you have been",
});
```

It returns the button, so that can still open a `Menu`. `words` takes elements too, and draws a paragraph in gray. A finger never sees it, so what a person must know belongs on the page. Give each of several with the same words, such as one in every row, and each that holds elements, a `key`. To say why a button does nothing, use `aria-disabled`: a `disabled` button hears no mouse.

`Tabs` shows one part of a page at a time. `label` says what the row switches:

```ts
Tabs(h, {
	label: "Whose notes",
	onSelect: (tab) => Message.Selected({ tab }),
	tabs: [
		{ children: () => [mine], label: "Mine", value: "mine" },
		{ children: () => [shared], label: "Shared", value: "shared" },
	],
	value: model.tab,
});
```

## Draw a page of settings

Each row is a button that opens where a person changes one thing. `detail` is what it is now, `value` a word about it at the end:

```ts
Settings(h, { title: "Mail" }).children(
	SettingsNote(h).children("We could not reach your address."),
	SettingsGroup(h).children(
		SettingsRow(h, { detail: "ada@app.test", label: "Address", value: "Confirmed" }).on("click", Message.Opened({ row: "address" })),
		SettingsRow(h, { detail: "Every morning", label: "Summary" }).on("click", Message.Opened({ row: "summary" })),
	),
);
```

## Say why nothing is there

```ts
EmptyState(h, { description: "What you write appears here", title: "No notes yet" }).children(
	Button(h).on("click", Message.Writing()).children("Write one"),
);
Failure(h, { message: "The notes did not load", retry: Message.Retried(), retrying: model.retrying });
Loading(h, { label: "Loading your notes…" });
```

`EmptyState` hands you the row for what a person can do about it, and takes a `picture` above its title. `Failure` tells a screen reader at once and keeps the focus on Retry while the next try runs. Leave `retry` out where another try cannot help. `Loading` stays invisible for its first moments, so a quick answer does not flicker. `Failure` and `Loading` fit `failure` and `loading` of `sessionApp` in [`@shivaedev/client`](https://github.com/ShivaeDev/platform/tree/main/packages/client#readme) as they are.

With `whole: true` each of them is the page's `<main>` instead of a part of it, such as a page that does not exist.
