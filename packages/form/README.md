# @shivaedev/form

Keep input values, decoded submissions and fresh server data in one form. Define fields with Effect Schema, submit domain values, and preserve local edits when a refresh or save finishes.

## Why you want this

An input gives you a string; your service needs a number. Meanwhile, fresh server data can arrive beside an unsaved edit. Repeating those conversions and merge rules in components makes every form another state machine. Here, the schema owns the conversion and the form owns the editing session:

```ts
const Quantity = Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))));

const order = form(Schema.Struct({ name: Schema.String, quantity: Quantity }), {
	initialValues: { name: "Paper", quantity: "300" },
	onSubmit: Effect.succeed,
});

order.change("name", "Copy paper");
order.receive({ name: "Paper", quantity: "350" });
```

The name stays `"Copy paper"`; the untouched quantity becomes `"350"`. Submitting gives the handler quantity `350`, a number. The same form can be used through native atoms or small React hooks, so the component does not need another draft model.

## Using it

A form is one **editing session** over a `Schema.Struct`. Its fields hold **encoded values**, what an input edits; its handler receives **decoded values**, what the schema makes of them. The **baseline** is the encoded value that an edit is compared with: it starts as `initialValues` and moves when the server sends values or a save succeeds. A field that equals its baseline follows the server, an edited field keeps its input, and discarding goes back to the baseline.

Make one form per record and signed-in session. In an application with `@shivaedev/react`, [`useEditor` and `useCreate`](https://github.com/ShivaeDev/platform/blob/main/packages/react/README.md) make the form, feed it the server's values and reset it; the rest of this page describes the form they return.

```sh
pnpm add @shivaedev/form effect
pnpm add @effect/atom-react react
```

The second line is for the React hooks; the form itself needs only `effect`. There is no root entry: import each name from the module that defines it. The package needs Node 24 or newer.

### Declare the form

```ts
import { Effect, Schema } from "effect";
import { form } from "@shivaedev/form/form.ts";

const Quantity = Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))));
const Order = Schema.Struct({ name: Schema.NonEmptyString, quantity: Quantity });

const newOrder = () =>
	form(Order, {
		initialValues: { name: "Paper", quantity: "300" },
		onSubmit: (values) => Effect.succeed(values),
	});
```

Keep the non-empty step in `Quantity`: `Schema.FiniteFromString` alone decodes a blank input to `0`. For a number that may stay empty, wrap everything after the trim in `emptyAsNull` from `@shivaedev/form/emptyAsNull.ts`, which decodes `""` to `null`.

The schema is the only place that says what is valid, in its own words: `Schema.String.check(Schema.isNonEmpty({ message: "Enter the order name" }))`. An empty `Schema.NonEmptyString` says `Required`. A check that needs the server while someone types is a codec whose decoding is an Effect. When the schema or the handler needs services, pass `runtime: Atom.runtime(layer)`; a missing service does not compile.

### Show it

```tsx
import { useState } from "react";
import { useDirty, useField, useSubmit } from "@shivaedev/form/react.ts";

function FieldError({ message }: { readonly message: string | undefined }) {
	if (message === undefined) return null;
	return <p role="alert">{message}</p>;
}

export function OrderEditor() {
	const [order] = useState(newOrder);
	const name = useField(order, "name");
	const submit = useSubmit(order);
	const dirty = useDirty(order);

	return (
		<>
			<label>
				Name <input value={name.value} onBlur={name.onBlur} onChange={(event) => name.onChange(event.target.value)} />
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

An untouched field shows no message until she leaves it, edits it or saves. A message belongs to the value it was given for, so an answer about older input never appears beside newer input.

`useFieldAt(order, ["address", "city"])` from `@shivaedev/form/useFieldAt.ts` binds a nested value in the same way. A path stops at an optional or nullable parent: bind the parent and replace the whole of it. A message about the form as a whole, such as two passwords that differ, is at `order.errorAt([])`; read it with `useAtomValue`.

A field holds any value, not only text. A choice that she has to save, such as a picked photo or a chosen day, is a field as well, so do not keep it in `useState`:

```tsx
const NewPhoto = Schema.Struct({ day: Schema.String, photo: Schema.NullOr(Schema.File) });

export function PhotoInput({ day }: { readonly day: string }) {
	const [newPhoto] = useState(() => form(NewPhoto, { initialValues: { day, photo: null }, onSubmit: Effect.succeed }));
	const photo = useField(newPhoto, "photo");
	return <input accept="image/*" onChange={(event) => photo.onChange(event.target.files?.item(0) ?? null)} type="file" />;
}
```

The hooks read the registry from `RegistryContext` of `@effect/atom-react`. Outside React, mount `order.dirty` in an `AtomRegistry`, edit with `order.change` or `order.changeAt`, and write the `order.submit` atom.

While a screen uses a form with unsaved changes, an installed app does not [restart into a new version of its page](https://github.com/ShivaeDev/platform/blob/main/packages/native/README.md#update-the-page-without-a-store-release). So use one for everything that she has to save, and none for a search or filter box, which nobody saves.

### Save it

`onSubmit` receives the decoded values, the `submitter` that [refuses a field](#refuse-a-value), and the encoded values as they were when she saved. Input that the schema refuses fails with `Invalid` before the handler runs. `submit.result` holds the native result, and the application words every failure that no field shows.

| What happens                                    | What the form does                                                            |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `order.receive(values)` brings the server's row | Untouched fields take the new value, edited ones keep theirs.                 |
| The save succeeds                               | What was submitted becomes the baseline; what she typed since stays an edit.  |
| The save fails                                  | Every input stays.                                                            |
| Server values arrive while a save runs          | They are the baseline, and the save does not replace them.                    |
| `order.revert()`                                | Goes back to the latest baseline and removes an optional field she has added. |

`receive` takes encoded values, so a number arrives as `String(row.quantity)`. After a save, the input still shows what she typed, such as a name with a space behind it. To show how the server spells it, map the handler's result with `savedValues: (saved) => encodedValues`; fields edited since keep their input.

The `order.validate` atom shows every message and decodes the form without saving, for a preview or the next step of a wizard. It succeeds with the `encoded` and `decoded` values.

### Refuse a value

A save whose answer is about one field puts it there with `submitter.fail`, which takes a field's name or a path:

```ts
const invitation = form(Invitation, {
	initialValues: { guests: [{ email: "", id: "first" }] },
	onSubmit: (values, submitter) =>
		sendInvitation(values).pipe(Effect.catchTag("AlreadyInvited", ({ index }) => submitter.fail(["guests", index, "email"], "Already invited"))),
});
```

`Invitation` and `sendInvitation` are the application's schema and save. Every other failure stays the save's own. The message goes when she changes that value. `useEditor` and `useCreate` do this for a declared field rejection without any code.

### Rows

A path names a row by its index in the submitted values. The rejection then follows its row by the row's `id`, a string or number that no other row of the field has: it moves with the row, also when it arrives after the move, and goes when that value changes or the row is removed. A row without an `id` keeps its rejection at its place for as long as the same value stands there, and rows that share an `id` lose it with the next change to any row of the field. This holds for the rows of a top-level array; rows inside a row go by their place.

### Persist input across reloads

```tsx
import { form } from "@shivaedev/form/form.ts";
import { usePersistedDraft } from "@shivaedev/form/react.ts";

const persistedDraft = usePersistedDraft({ key: "order:123" });
const [order] = useState(() => form(Order, { initialValues, onSubmit, persistedDraft }));
```

Under react's `SessionBoundary` a form keeps its draft in the browser, for the signed-in person. `useEditor` and `useCreate` take `persistedDraft: { key }` as they are. While nobody is signed in, a form stores nothing.

Choose a key per record that stays the same when the record changes on the server, and a new key when the form's fields change. After a reload her edits come back and every other field shows the server's newer value. A save or a discard removes the draft; what she types while a save runs stays in it. Every other open form with the same key, in this window or another, shows the draft too, except in a field that is edited there.

Signing out removes all her drafts, also those of an earlier page load. So does a page that finds nobody, or somebody else, signed in. A draft also goes when it is older than seven days, larger than 256 KiB or damaged. A browser that refuses storage leaves the form working without drafts.

A draft never holds a `Schema.Redacted` field, nor a field whose name the log would mask, such as `currentPassword` or `accessToken`, at any depth. After a reload such a field starts again from `initialValues`.

Without React, make the session yourself:

```ts
import { Effect } from "effect";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { draftPersistence } from "@shivaedev/form/adapters/draftPersistence.ts";
import { draftSession } from "@shivaedev/form/adapters/draftSession.ts";

const persistence = yield* draftPersistence.pipe(Effect.provide(browserDraftStorage));
const session = draftSession(user.id, persistence);
```

Pass it as `persistedDraft: { key, session }`. Call `session.sweep()` when the session starts and `session.drop()` at sign-out, and `clearDrafts(persistence)` from the same module when the application starts with nobody signed in.

To keep drafts elsewhere, provide `DraftStorageProvider` from `@shivaedev/form/persistence.ts` with a `DraftStorage`. `keys` lists the stored keys that begin with a text. `removeItem` and `setItem` may receive the `expected` stored text; they must then compare and write in one step, changing nothing when the stored text is another. In Electron, do this in the process that owns the store. `storage` is called once per form. `subscribe` tells it each change by another form, in this window or elsewhere, in the order it was stored, and leaves out the form's own changes.

### Secret inputs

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
