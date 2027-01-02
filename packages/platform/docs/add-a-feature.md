# Add a feature

Ada wants a list of the books she plans to read, and to tick off the ones she has finished. You build that here, from the table to the button, in the app from [Your first app](./quickstart.md).

## Start from a working module

In the app's folder:

```sh
pnpm dlx @shivaedev/create-app resource books
pnpm format
pnpm dev
```

The page is at `/books`. Give it a link in `src/client/MainMenu.ts`:

```ts
pageLink(h, AppRoute.BooksPage).class(LINK).children("Books"),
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
		registration.ts       gives the module its services and its table
		lifecycle.spec.ts     the server's stories
	client/
		Page.ts               the page: its address, what it reads and what it shows
		list.dom.spec.ts      the page's stories
	test-support/             what the stories can do
```

You register nothing by hand. `pnpm dev` finds the module and its page by their files.

A book has only a title, and nobody can tick it off yet. That is your part.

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

export const BooksRepository = defineRepository(StoredItem, { table: keys });
```

`owner` puts a person's books into the export of her data and removes them with her account. `bucket` tells a change of Ada's books from a change of Ben's. From then on every read, change and delete names the person too, so code that takes an id from the browser and forgets whose book it is does not compile.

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

`client/Page.ts` came with the module and exports `BooksPage`. It is one `page`: its address, who may see it, what it reads and what it draws. The form above the list is one line, because the command says which fields there are:

```ts
const NewItem = form(api.books.create, (item, { save }) => [item.title("Title"), save("Add")]);
```

It checks what Ada types, sends it, and is empty again once the book is saved. When a book gets another field that she fills in, name it here.

Put the button beside each book. `send` gives it the command to run:

```ts
import type { Effect } from "effect";
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";

type Book = Effect.Success<ReturnType<typeof api.books.list.run>>[number];

function bookRow<M>(h: Html.H<M>, { finished, id, title }: Book) {
	return h.li
		.key(`${id}`)
		.children(
			`${title} `,
			finished
				? "✓"
				: Button(h, "I have read it", { runs: send(api.books.finish, { id }), variant: "outline" }).attr("aria-label", `I have read ${title}`),
		);
}

// in view, in place of the list:
h.ul.attr("aria-label", title).children(items.map((book) => bookRow(h, book))),
```

Add a book and press "I have read it". The list shows both changes, and nothing in your code told it to: the repository saved a book of Ada's, and the server ran her open list again. A second window shows them too. You also draw no failure: the page says what to do when the list cannot be read, and a refused press shows the message that the command failed with.

[Pages](./pages.md) has everything else that a page can say.

## 5. Prove it

A story uses the page the way Ada does, against the real server and a clean database. Replace the one in `client/list.dom.spec.ts`:

```ts
import { expect } from "vitest";
import { screen } from "#modules/books/test-support/screen.ts";

screen.it("ada adds a book and ticks it off when she has read it", [], function* ({ click, controlTexts, enter, settle }) {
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

The stories in `server/lifecycle.spec.ts` came with the module. They prove that Ben cannot list Ada's books and that a visitor gets nothing. One that Ben cannot finish her book either is a good next one: [Write a story](../../test-story/README.md#write-a-story) shows how.

## When your feature needs more

| You want                                              | Read                                                                                           |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| to refuse a second book with the same title           | [Say no](../../contract/README.md#say-no), and show it beside the input                        |
| rows that belong to a family, a team or a club        | [Share with a group](./share-with-a-group.md)                                                  |
| to book a tool or a room for some days                | [Book days](./book-days.md)                                                                    |
| to bring a list in from Excel, or take one out        | [Lists from Excel](./spreadsheets.md)                                                          |
| to show who wrote something                           | [The names of people](../../identity/README.md#point-your-tables-at-a-person)                  |
| to let others read a list, or only some people        | [Decide who may read](../../contract/README.md#decide-who-may-read)                            |
| a code that nobody can guess, for an invitation       | [server](../../server/README.md#make-a-code-that-nobody-can-guess)                             |
| several writes that belong together                   | [Write a command](../../contract/README.md#write-a-command)                                    |
| to edit a book, with two people at it                 | [Edit a record](../../form/README.md#edit-a-record)                                            |
| a page for one book, a search, or a link back         | [Pages](./pages.md)                                                                            |
| a dialog, a menu or a switch                          | [kit](../../kit/README.md)                                                                     |
| a table that people sort and search                   | [table](../../table/README.md)                                                                 |
| SQL of your own, relations, or a value to keep secret | [sql](../../sql/README.md)                                                                     |
| a photo of the book                                   | [photos](../../photos/README.md)                                                               |
| to send a mail                                        | [email](../../email/README.md)                                                                 |
| to remind her the day before                          | [Remind somebody](../../email/README.md#remind-somebody-before-a-date)                         |
| to know which day it is where she lives               | [A person's day](../../identity/docs/account-day.md)                                           |
| to change a page when something expires or opens      | [When only time changes the answer](../../changes/README.md#when-only-time-changes-the-answer) |
| the same on her phone, if the app is in a store       | [push](../../push/README.md)                                                                   |
| something slow, or something at three in the morning  | [jobs](../../jobs/README.md)                                                                   |
| to ask another service for the book's cover           | [http](../../http/README.md)                                                                   |
| a page for the people who run the app                 | [admin](../../admin/README.md)                                                                 |
