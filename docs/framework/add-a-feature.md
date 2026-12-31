# Add a feature

Ada wants a list of the books she plans to read, and to tick off the ones she has finished. You build that here, from the table to the button, in the app from [Your first app](./quickstart.md).

## Start from a working module

In the app's folder:

```sh
pnpm dlx @shivaedev/create-app resource books
pnpm format
pnpm dev
```

Sign in at `http://127.0.0.1:5173` and choose Books in the menu. There is a page with a form and an empty list, and behind it everything that a list of your own things needs:

```text
src/modules/books/
	Books.ts                  the operations of this module
	model.ts                  what a book is, for server and browser
	server/
		migrations/           the table
		Repository.ts         reads and writes the table
		List.ts               one operation
		Create.ts             another one
		registration.ts       tells the server about the module
		lifecycle.spec.ts     the server's stories
	client/
		module.tsx            the page's address and its link in the menu
		Screen.tsx            the page
		Create.tsx            the form
		list.dom.spec.ts      the page's stories
	test-support/             what the stories can do
```

You register nothing by hand. `pnpm dev` finds the module by its files.

A book has only a title, and nobody can tick it off yet. That is your part.

## 1. Give the table a column

A migration that has run never changes. So the new column gets a file of its own, `server/migrations/0006_finished_books.ts`. Take the number after the highest one in your app:

```ts
import { Effect } from "effect";
import { SqlClient } from "effect/sql";

export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`alter table books add column finished boolean not null default false`;
});
```

`pnpm dev` applies it when you save. If it fails, the terminal says why and the app keeps running. In production, migrations run before the new version starts, while the old one still serves. The default is what keeps the old version working: it adds books without knowing the column.

## 2. Say what a book is

`model.ts` describes a book once, for the database, the server and the screen. Add `finished` to `Item` and to `toItem`, and add `BookId`, which you need in a moment:

```ts
import { Schema } from "effect";
import { Model } from "effect/schema";
import { collection } from "@shivaedev/changes/keys.ts";

export class Item extends Model.Class<Item>("BooksItem")({
	finished: Schema.Boolean,
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	title: Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a title" })),
}) {}

export const Fields = Schema.Struct({ title: Item.fields.title });
export const BookId = Schema.Struct({ id: Schema.Number });
export const keys = collection("books", Schema.String, { userId: Schema.String });

export function toItem({ finished, id, title }: typeof Item.json.Type): typeof Item.json.Type {
	return { finished, id, title };
}
```

- `id` has no `insert`, because the database chooses it.
- `Fields` is what Ada fills in. The form and the server both check it, so an empty title shows "Enter a title" before anything is sent.
- `keys` names the table, and says that its rows belong to a user. Lists use that to know when to update.

The owner is not here, because the browser has no use for it. `server/Repository.ts` adds it for the server:

```ts
class StoredItem extends Model.Class<StoredItem>("StoredBooksItem")({
	...Model.fields(Item),
	userId: owner(bucket(Schema.String)),
}) {}

const makeBooksRepository = makeRepository(StoredItem, { collection: keys, idColumn: ["id", "userId"] });
```

`owner` puts a person's books into the export of her data and removes them with her account. `bucket` tells a change of Ada's books from a change of Ben's. `idColumn` asks for both values wherever one book is read, changed or deleted, so code that forgets whose book it is does not compile.

## 3. Write what she can do

The compiler now points at `Create.ts`, because a new book has to say whether it is finished. Tell it in `run`:

```ts
return yield* repository.insert({ finished: false, title, userId }).pipe(Effect.map(toItem));
```

In `List.ts`, let the list return the new column:

```ts
return yield* repository.findMany({ orderBy: { direction: "desc", field: "id" }, select: ["finished", "id", "title"], where: { userId } });
```

Then write the new operation, `server/Finish.ts`:

```ts
import { Effect } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { BookId } from "#modules/books/model.ts";
import { BooksRepository } from "#modules/books/server/Repository.ts";

export const Finish = command("finish", {
	payload: BookId,
	*run({ id }) {
		const repository = yield* BooksRepository;
		const { id: userId } = yield* SessionUser;
		const book = yield* repository
			.findById({ id, userId })
			.pipe(Effect.catchTag("NoSuchElementError", () => Effect.fail(new NotFound({ message: "Book not found" }))));
		yield* repository.update({ ...book, finished: true });
	},
});
```

`payload` is what the browser sends. `run` does the work, and everything it needs it takes with `yield*`.

**`findById({ id, userId })` is what keeps Ben away from Ada's books.** The id comes from the browser, and anybody can send any number. The user comes from the session. For Ben, a book of Ada's is simply not found, and he reads your message.

Last, import it in `Books.ts` and add it to the list there:

```ts
operations: [List, Create, Finish],
```

`middleware: AuthenticatedUser` in the same file turns away everybody who is not signed in. When you save, `pnpm dev` writes the browser's client into `src/generated`, with `finish` in it. If your editor still says that the generated file is stale, run `pnpm generate`.

## 4. Build the page

The form came with the module, in `client/Create.tsx`:

```tsx
const create = useCreate(useClient(Books).create, { initialValues: { title: "" } });
const title = useField(create.form, "title");
```

`useCreate` knows the fields from the command. It checks them, sends them, and empties the form once the book is saved. When a book gets another field that Ada fills in, give it a `useField` and a `TextField` here.

The button goes into `client/Finish.tsx`:

```tsx
import type { ReactElement } from "react";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Button } from "#client/ui/button.tsx";
import { Books } from "#generated/modules/books/Books.ts";
import type { Item } from "#modules/books/model.ts";

export function BookFinish({ book }: { readonly book: typeof Item.Type }): ReactElement {
	const finish = useAction(useClient(Books).finish);
	if (book.finished) {
		return <span>✓</span>;
	}
	return (
		<Button aria-label={`I have read ${book.title}`} disabled={finish.pending} onClick={() => finish.dispatch({ id: book.id })} variant="outline">
			I have read it
		</Button>
	);
}
```

In `client/Screen.tsx`, replace `listOf` to put it beside each book:

```tsx
import { BookFinish } from "#modules/books/client/Finish.tsx";
import type { Item } from "#modules/books/model.ts";

function listOf(books: readonly (typeof Item.Type)[]): ReactElement {
	if (books.length === 0) {
		return <p>No books yet.</p>;
	}
	return (
		<ul aria-label="Books">
			{books.map((book) => (
				<li key={book.id}>
					{book.title} <BookFinish book={book} />
				</li>
			))}
		</ul>
	);
}
```

Add a book and click "I have read it". The list shows both changes, and nothing in your code told it to: the repository saved a book of Ada's, and the server ran her open list again. A second window shows them too. `QueryView` also shows what to do while the list loads or when it cannot, and a refused click shows the message that the command failed with.

`client/module.tsx` gives the page its address, and its `menu` puts the link into the app's menu. Change the words there.

## 5. Prove it

A story uses the page the way Ada does, against the real server and a clean database. Replace the one in `client/list.dom.spec.ts`:

```ts
import { expect } from "vitest";
import { screen } from "#modules/books/test-support/screen.ts";

screen.it("ada adds a book and ticks it off when she has read it", [], function* ({ click, controlTexts, enter, settle }) {
	yield* settle();
	yield* click({ name: "Books", role: "link" });
	yield* settle();
	yield* enter({ label: "Title" }, "Emma");
	yield* click({ name: "Add", role: "button" });
	yield* settle();
	expect(yield* controlTexts("main li")).toStrictEqual(["Emma I have read it"]);

	yield* click({ name: "I have read Emma", role: "button" });
	yield* settle();

	expect(yield* controlTexts("main li")).toStrictEqual(["Emma ✓"]);
});
```

```sh
pnpm test src/modules/books
pnpm ready
```

The stories in `server/lifecycle.spec.ts` came with the module. They prove that Ben cannot list Ada's books and that a visitor gets nothing. One that Ben cannot finish her book either is a good next one: [Write a story](../../packages/test-story/README.md#write-a-story) shows how.

## When your feature needs more

| You want                                              | Read                                                                             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------- |
| to refuse a second book with the same title           | [Say no](../../packages/contract/README.md#say-no), and show it beside the input |
| to let others read a list, or only some people        | [Decide who may read](../../packages/contract/README.md#decide-who-may-read)     |
| a code that nobody can guess, for an invitation       | [server](../../packages/server/README.md#make-a-code-that-nobody-can-guess)      |
| several writes that belong together                   | [Write a command](../../packages/contract/README.md#write-a-command)             |
| to edit a book, with two people at it                 | [Edit a record](../../packages/react/README.md#edit-a-record)                    |
| a page for one book                                   | [A page and its address](../../packages/react/README.md#a-page-and-its-address)  |
| SQL of your own, relations, or a value to keep secret | [sql](../../packages/sql/README.md)                                              |
| a photo of the book                                   | [photos](../../packages/photos/README.md)                                        |
| to send a mail                                        | [email](../../packages/email/README.md)                                          |
| to remind her the day before                          | [Remind somebody](../../packages/email/README.md#remind-somebody-before-a-date)  |
| to know which day it is where she lives               | [A person's day](../../packages/identity/docs/account-day.md)                    |
| the same on her phone, if the app is in a store       | [push](../../packages/push/README.md)                                            |
| something slow, or something at three in the morning  | [jobs](../../packages/jobs/README.md)                                            |
| to ask another service for the book's cover           | [http](../../packages/http/README.md)                                            |
| a page for the people who run the app                 | [admin](../../packages/admin/README.md)                                          |
