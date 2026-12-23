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

Run `pnpm migrate`. In production it runs before the new version starts, while the old one still serves. The default is what keeps the old version working: it adds books without knowing the column.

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

<<<<<<< HEAD

| You want                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Read                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| to refuse a second book with the same title                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | [Say no](../../packages/contract/README.md#say-no), and show it beside the input |
| to let others read a list, or only some people                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | [Decide who may read](../../packages/contract/README.md#decide-who-may-read)     |
| several writes that belong together                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | [Write a command](../../packages/contract/README.md#write-a-command)             |
| to edit a book, with two people at it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [Edit a record](../../packages/react/README.md#edit-a-record)                    |
| a page for one book                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | [A page and its address](../../packages/react/README.md#a-page-and-its-address)  |
| SQL of your own, relations, or a value to keep secret                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [sql](../../packages/sql/README.md)                                              |
| something slow, or something at three in the morning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | [jobs](../../packages/jobs/README.md)                                            |
| to ask another service for the book's cover                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | [http](../../packages/http/README.md)                                            |
| a page for the people who run the app                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | [admin](../../packages/admin/README.md)                                          |
| =======                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| The command writes the screen kit in `src/modules/bookmarks/test-support/screen.ts` and its first story in `client/list.dom.spec.ts`. The kit opens `/bookmarks` for a signed-in account in the real app, against the real host in an isolated PostgreSQL database, and renders it in happy-dom; the story checks the heading and the empty list. Extend that kit and add stories to that file, as [the notes screen kit](../../examples/starter/src/modules/notes/test-support/screen.ts) and [its stories](../../examples/starter/src/modules/notes/client/writingNotes.dom.spec.ts) do: give the kit verbs that type a title and submit the form, then assert that a blank or whitespace-only title shows its message without sending a command, and that a successful creation shows the new bookmark in the list and clears the input. Like the server stories, the screen stories need `TEST_DATABASE_URL`. |

```sh
pnpm test src/modules/bookmarks/client/list.dom.spec.ts
pnpm lint
pnpm typecheck
pnpm build
```

## Move an existing module to this shape

An application whose modules declare operations without `run`, group them with `contract` and serve them with a handler map moves one module at a time. The host serves both forms side by side: a defined module registers as `module:`, a contract served by hand-written handlers keeps its `group` plus `handlers` registration, and both sit in the same `modules` list, as the [server guide](../../packages/server/README.md#put-your-modules-in) shows. The host refuses to start when a defined module's queries are served by any handler other than its generated ones, so all of a module's operations move together. Quality reports each contract still on the old form as `biome/plugin`: move the module, or record the ones left with `pnpm baseline write --rule biome/plugin`, and each move lowers that count. For one module:

1. Write each operation as its own file under `server/`: the handler's body becomes `run`, and the declaration keeps only its `payload`. Drop `success` and `rejections`, which the generator derives, a `readPolicy` of `signedIn`, which is the default, and an `invalidates` that returns no keys, which is the default too. Keep `reads` and `invalidates` that name keys, and a policy that is not `signedIn`. An `invalidates` that reads the command's result, its second argument in the old form, does not move as it is: a command written with `run` checks `invalidates` before `run`, so it receives only the payload and the viewer, and a function that expects the result fails to compile. Return those keys from `run` with `commandResult({ result, invalidates })`, as [contract's guide](../../packages/contract/README.md#server-only-command-keys) shows.
2. Return the public shape from `run`, such as `toItem(row)`. What `run` returns is what the browser receives; no success schema drops the fields a row carries beyond it.
3. Delete failure handling that existed only for the boundary. `InternalServerError` and `ServiceUnavailable` are on every operation and can no longer be listed, and the boundary answers a retryable `SqlError` itself, so `catchTag("SqlError", …)` and a `transact({ onSqlError })` that mapped every SQL failure go. A constraint violation that means something to the person stays mapped in `run`, with `mapSqlError` from `@shivaedev/sql/mapSqlError.ts` or a `catchTag`, as the [constraint guide](./constraint-errors.md) shows. A stale write to a versioned repository answers `Conflict` without a mapping.
4. Move what the generated file must import into `model.ts` or another file the operations import through a package import such as `#modules/bookmarks/model.ts`: rejection classes and payload schemas. The generator refuses such a value declared in the operation's own file or imported there by a relative path. The collections that `reads` and `invalidates` use may stay beside the operation, because the generated file copies no keys.
5. Let each operation yield what it needs. A service whose methods only forwarded to the repository has no callers once the operations yield the repository, and goes; a service with its own state or ports stays and is yielded the same way.
6. Write the module file with `defineModule`, under the contract's name and with its `middleware`, `subject` and `keyScope`. A module's RPC tags are its name and the operation's name joined by a dot, as a contract's are, so the client's calls keep their names.
7. Register it with `module:` in place of `group` and `handlers`, keeping `services` and `ports` for what the operations yield, and import the generated contract from `#generated/...` in client code in place of the shared contract.

A stream is always declared without `run`, so a module's stream stays in a `contract` of its own name, served by its hand-written handlers and registered as `group` plus `handlers` beside the defined module; every module and contract carries its own `<name>.$changes` subscription. A story kit that fakes a moved module serves its generated contract with `Notes.application.toLayer`; the compiler then holds each fake handler to the success and rejections the operation's `run` admits.

> > > > > > > origin/main
