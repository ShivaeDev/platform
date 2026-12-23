# Add a feature

Ada wants a list of the books she plans to read, and to tick off the ones she has finished. You build that here, from the table to the button, in the app from [Your first app](./quickstart.md).

## Start from a working module

In the app's folder:

```sh
pnpm dlx @shivaedev/create-app resource books
pnpm format
pnpm dev
```

Sign in and open `http://127.0.0.1:5173/books`. There is a page with an empty list, and behind it everything that a list of your own things needs:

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
		module.tsx            the page's address
		Screen.tsx            the page
		list.dom.spec.ts      the page's stories
	test-support/             what the stories can do
```

You register nothing by hand. `pnpm dev` finds the module by its files.

The page cannot add a book yet, and a book has only a title. That is your part.

## 1. Give the table a column

A migration that has run never changes. So the new column gets a file of its own, `server/migrations/0007_finished_books.ts`. Take the number after the highest one in your app:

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
export const keys = collection("books", Schema.Number, { userId: Schema.String });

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
```

`owner` puts a person's books into the export of her data and removes them with her account. `bucket` tells a change of Ada's books from a change of Ben's.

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
import { Option } from "effect";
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
		const book = yield* repository.findOne({ where: { id, userId } });
		if (Option.isNone(book)) {
			return yield* new NotFound({ message: "Book not found" });
		}
		yield* repository.update({ ...book.value, finished: true });
	},
});
```

`payload` is what the browser sends. `run` does the work, and everything it needs it takes with `yield*`.

**`where: { id, userId }` is what keeps Ben away from Ada's books.** The id comes from the browser, and anybody can send any number. The user comes from the session. For Ben, a book of Ada's is simply not found, and he reads your message.

Last, import it in `Books.ts` and add it to the list there:

```ts
operations: [List, Create, Finish],
```

`middleware: AuthenticatedUser` in the same file turns away everybody who is not signed in. When you save, `pnpm dev` writes the browser's client into `src/generated`, with `finish` in it. If your editor still says that the generated file is stale, run `pnpm generate`.

## 4. Build the page

The form goes into `client/Create.tsx`:

```tsx
import type { ReactElement } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { FieldError } from "#client/FieldError.tsx";
import { Button } from "#client/ui/button.tsx";
import { Input } from "#client/ui/input.tsx";
import type { Books } from "#generated/modules/books/Books.ts";

export function BookCreate({ client }: { readonly client: ContractClient<typeof Books> }): ReactElement {
	const create = useCreate(client.create, { initialValues: { title: "" } });
	const title = useField(create.form, "title");
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				create.save();
			}}
		>
			<label htmlFor="book-title">New book</label>
			<Input id="book-title" onBlur={title.onBlur} onChange={(event) => title.onChange(event.target.value)} value={title.value} />
			<FieldError error={title.error} id="book-title-error" />
			<Button disabled={create.saving} type="submit">
				Add book
			</Button>
		</form>
	);
}
```

`useCreate` knows the fields from the command. It checks them, sends them, and empties the form once the book is saved.

The button goes into `client/Finish.tsx`:

```tsx
import type { ReactElement } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { Button } from "#client/ui/button.tsx";
import type { Books } from "#generated/modules/books/Books.ts";
import type { Item } from "#modules/books/model.ts";

interface BookFinishProps {
	readonly book: typeof Item.Type;
	readonly client: ContractClient<typeof Books>;
}

export function BookFinish({ book, client }: BookFinishProps): ReactElement {
	const finish = useAction(client.finish);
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

And `client/Screen.tsx` puts both on the page:

```tsx
import type { ReactElement } from "react";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import type { Books } from "#generated/modules/books/Books.ts";
import { BookCreate } from "#modules/books/client/Create.tsx";
import { BookFinish } from "#modules/books/client/Finish.tsx";
import type { Item } from "#modules/books/model.ts";

interface ScreenProps {
	readonly client: ContractClient<typeof Books>;
}

export function BooksScreen({ client }: ScreenProps): ReactElement {
	function listOf(books: readonly (typeof Item.Type)[]): ReactElement {
		if (books.length === 0) {
			return <p>No books yet.</p>;
		}
		return (
			<ul aria-label="Books">
				{books.map((book) => (
					<li key={book.id}>
						{book.title} <BookFinish book={book} client={client} />
					</li>
				))}
			</ul>
		);
	}
	return (
		<main className="space-y-4 p-8">
			<h1 className="text-3xl font-semibold">Books</h1>
			<BookCreate client={client} />
			<QueryView content={listOf} query={useQuery(client.list.query())} />
		</main>
	);
}
```

Add a book and click "I have read it". The list shows both changes, and nothing in your code told it to: the repository saved a book of Ada's, and the server ran her open list again. A second window shows them too. `QueryView` also shows what to do while the list loads or when it cannot, and a refused click shows the message that the command failed with.

One line is missing. `client/module.tsx` gives the page its address, and `menu` puts it into the app's menu. Import `Link` beside `createRoute` from `@tanstack/react-router`, and add this above `routes`:

```tsx
menu: [<Link key="books" to="/books">Books</Link>],
```

## 5. Prove it

A story uses the page the way Ada does, against the real server and a clean database. Replace the one in `client/list.dom.spec.ts`:

```ts
import { expect } from "vitest";
import { screen } from "#modules/books/test-support/screen.ts";

screen.it("ada adds a book and ticks it off when she has read it", [], function* ({ click, controlTexts, enter, settle }) {
	yield* settle();
	yield* enter({ label: "New book" }, "Emma");
	yield* click({ name: "Add book", role: "button" });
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
| several writes that belong together                   | [Write a command](../../packages/contract/README.md#write-a-command)             |
| to edit a book, with two people at it                 | [Edit a record](../../packages/react/README.md#edit-a-record)                    |
| a page for one book                                   | [A page and its address](../../packages/react/README.md#a-page-and-its-address)  |
| SQL of your own, relations, or a value to keep secret | [sql](../../packages/sql/README.md)                                              |
| something slow, or something at three in the morning  | [jobs](../../packages/jobs/README.md)                                            |
| to ask another service for the book's cover           | [http](../../packages/http/README.md)                                            |
| a page for the people who run the app                 | [admin](../../packages/admin/README.md)                                          |
