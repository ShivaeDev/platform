# @shivaedev/form

A form for React that knows what an input holds, what your service gets, and what the server has now. When fresh data arrives while a person is typing, their edits stay and the rest follows.

**On [Effect UI](https://effect.website),** a form is [a command and the words of its fields](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/effect-ui.md). The rest of this page is about React.

**In an app with [`@shivaedev/react`](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#edit-a-record), start there.** Its `useEditor` and `useCreate` make the form for a record, give it the server's values and save it. This page describes the form that they return, and how to make one yourself.

## Declare the form

```ts
import { Schema } from "effect";
import { form } from "@shivaedev/form/form.ts";
import { NumberFromInput } from "@shivaedev/form/numberFromInput.ts";

const Order = Schema.Struct({ name: Schema.NonEmptyString, quantity: NumberFromInput });

const newOrder = () =>
	form(Order, {
		initialValues: { name: "Paper", quantity: "300" },
		onSubmit: (values) => saveOrder(values),
	});
```

The Schema says how an input's text becomes a value: she types `300`, and `saveOrder`, an Effect of your own, gets the number. `NumberFromInput` refuses a blank input, which `Schema.NumberFromString` reads as `0`. `OptionalNumberFromInput`, from the same module, reads a blank as `null`. Your model's own number schema adds its limits: `NumberFromInput.pipe(Schema.decodeTo(Grams))`, or `OptionalNumberFromInput.pipe(Schema.decodeTo(Schema.NullOr(Grams)))`.

The schema is the only place that says what is valid, in its own words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter the order name" }))`. A check without a message says what to do in plain words: a blank `Schema.NonEmptyString` says `Required`, `Schema.isBetween({ maximum: 10_000, minimum: 500 })` says `Enter 500 to 10,000`, and with the annotations `{ unit: "mL" }` as its second argument `Enter 500 to 10,000 mL`. What has no better words, such as a pattern, says `This does not look right`, so give a pattern a message. A check that needs the server while someone types is a codec whose decoding is an Effect. When the schema or the handler needs services, pass `runtime: Atom.runtime(layer)`; a missing service does not compile.

## Show it

```tsx
import { useAtomValue } from "@effect/atom-react";
import { useState } from "react";
import { useField, useSubmit } from "@shivaedev/form/react.ts";

function FieldError({ message }: { readonly message: string | undefined }) {
	if (message === undefined) {
		return null;
	}
	return <p role="alert">{message}</p>;
}

export function OrderEditor() {
	const [order] = useState(newOrder);
	const name = useField(order, "name");
	const submit = useSubmit(order);
	const dirty = useAtomValue(order.dirty);

	return (
		<>
			<label>
				Name <input value={name.value} onChange={(event) => name.onChange(event.target.value)} />
			</label>
			<FieldError message={name.error} />
			<button disabled={submit.submitting} onClick={submit.run} type="button">
				Save
			</button>
			<button disabled={!dirty} onClick={order.revert} type="button">
				Discard
			</button>
		</>
	);
}
```

A field shows no message until she edits it or saves, so one that she only passes through stays quiet. A message belongs to the value it was given for, so an answer about older input never appears beside newer input.

`useFieldAt(order, ["address", "city"])` from `@shivaedev/form/useFieldAt.ts` binds a nested value in the same way. A path stops at an optional or nullable parent: bind the parent and replace the whole of it. A message about the form as a whole, such as two passwords that differ, is at `order.errorAt([])`; read it with `useAtomValue`.

A field holds any value, not only text. A choice that she has to save, such as a day in a calendar, is a field as well, so do not keep it in `useState`. Photos come from [photos](https://github.com/ShivaeDev/platform/blob/main/packages/photos/docs/react.md).

The hooks read the registry from `RegistryContext` of `@effect/atom-react`. Outside React, mount `order.dirty` in an `AtomRegistry`, edit with `order.change` or `order.changeAt`, and write the `order.submit` atom.

## Save it

A field that she has not touched shows what the server has. The value that an edit is compared with is the **baseline**: first `initialValues`, then what the server sent or a save stored.

`onSubmit` receives the decoded values, the `submitter` that [refuses a field](#refuse-a-value), and the encoded values as they were when she saved. Input that the schema refuses fails with `Invalid` before the handler runs. `submit.result` holds the native result, and the application words every failure that no field shows.

| What happens                                    | What the form does                                                            |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `order.receive(values)` brings the server's row | Untouched fields take the new value, edited ones keep theirs.                 |
| The save succeeds                               | What was submitted becomes the baseline; what she typed since stays an edit.  |
| The save fails                                  | Every input stays.                                                            |
| Server values arrive while a save runs          | They are the baseline, and the save does not replace them.                    |
| `order.revert()`                                | Goes back to the latest baseline and removes an optional field she has added. |

When two people edit the same field, the last save wins, with or without a reload. To refuse a save that would overwrite someone else's change, compare `order.origins.value` with the values the server has now. It holds, for each edited field, the encoded value that the edit grew from, or `undefined` for an optional field that was absent. A newer value from the server does not move it, and it comes back with [the draft after a reload](#what-survives-a-reload):

```ts
order.change("name", "Copy paper");
order.receive({ name: "Card", quantity: "300" });
order.origins.value; // { name: "Paper" }, and the server has "Card"
```

`receive` takes encoded values, so a number arrives as `String(row.quantity)`. After a save, the input still shows what she typed, such as a name with a space behind it. To show how the server spells it, map the handler's result with `savedValues: (saved) => encodedValues`; fields edited since keep their input.

The `order.validate` atom shows every message and decodes the form without saving, for a preview or the next step of a wizard. It succeeds with the `encoded` and `decoded` values.

## Refuse a value

A save whose answer is about one field puts it there with `submitter.fail`, which takes a field's name or a path:

```ts
const invitation = form(Invitation, {
	initialValues: { guests: [{ email: "", id: "first" }] },
	onSubmit: (values, submitter) =>
		sendInvitation(values).pipe(Effect.catchTag("AlreadyInvited", ({ index }) => submitter.fail(["guests", index, "email"], "Already invited"))),
});
```

`Invitation` and `sendInvitation` are the application's schema and save. Every other failure stays the save's own. The message goes when she changes that value. `useEditor` and `useCreate` do this for a declared field rejection without any code.

## Rows

A path names a row by its index in the submitted values. The rejection then follows its row by the row's `id`, a string or number that no other row of the field has: it moves with the row, also when it arrives after the move, and goes when that value changes or the row is removed. A row without an `id` keeps its rejection at its place for as long as the same value stands there, and rows that share an `id` lose it with the next change to any row of the field. This holds for the rows of a top-level array; rows inside a row go by their place.

## What survives a reload

A form of react's [`useEditor` and `useCreate`](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#edit-a-record) keeps what a signed-in person typed in the browser. A form that you make with `form` keeps nothing.

After a reload her edits come back and every other field shows the server's newer value. A save or a discard removes the draft, and so does leaving the form, unless it was made with [`keepText`](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#edit-a-record). What she types while a save runs stays in it. Every other open form for the same record, in this window or another, shows the draft too, except in a field that is edited there.

Files that the form got as [`attachments`](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md#edit-a-record), such as photos, stay and go with her text. A file without any text beside it waits seven days. A second window that is already open shows them after a reload.

Signing out removes all her drafts, also those of an earlier page load. So does a page that finds nobody, or somebody else, signed in. A draft also goes when it is older than seven days or damaged. A browser that refuses storage leaves the form working without drafts.

A draft never holds a `Schema.Redacted` field, nor a field whose name the log would mask, such as `currentPassword` or `accessToken`, at any depth. After a reload such a field starts again from `initialValues`. So does a field that cannot be stored, such as a text that does not fit into 256 KiB; the other fields come back.

## Secret inputs

```tsx
import { Effect, Redacted, Schema } from "effect";

const signIn = form(Schema.Struct({ password: Schema.Redacted(Schema.NonEmptyString) }), {
	initialValues: { password: Redacted.make("") },
	onSubmit: Effect.succeed,
});

function Password() {
	const password = useField(signIn, "password");
	return <input type="password" value={password.value} onChange={(event) => password.onChange(event.target.value)} />;
}
```

The form and the handler hold a `Redacted` value; only `useField` and `useFieldAt` give the input its plain text. This works for a field that is itself `Schema.Redacted`, also an optional or nested one. A refused password says `Expected a valid value` in place of the schema's own message, which could repeat it. After a reload the field starts again from `initialValues`.

## Install

An application on `@shivaedev/platform` already has it. Another one adds it with:

```sh
pnpm add @shivaedev/form effect @effect/atom-react react
```

Without React, `effect` alone is enough.
