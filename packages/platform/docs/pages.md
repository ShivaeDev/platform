# Pages

A page is one file that exports a `page`. It says its address, who may see it, what it reads and what it draws.

```ts
// src/modules/books/client/book/Page.ts
import { page } from "@shivaedev/client/ui/page.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { api } from "#client/api.ts";
import { BookNumber } from "#modules/books/model.ts";

export const BookPage = page("/books/:bookId", {
	missing: { message: "Nobody has added this book.", title: "Book not found" },
	params: { bookId: BookNumber },
	queries: ({ params }) => ({ book: api.books.get.query({ id: params.bookId }) }),
	title: ({ book }) => book.title,
	view: (h, { book, refresh, refreshing, title }) =>
		h.main(
			h.h1(title),
			h.a.attr("href", AppRoute.BooksPage.href()).children("All books"),
			h.button.disabled(refreshing).on("click", refresh).children("Refresh"),
		),
	who: "signedIn",
});
```

Write the file and run `pnpm generate` (`pnpm dev` and `pnpm typecheck` do it for you). It finds every exported `page`, and `AppRoute`, the app's pages and the clients of all contracts have it from then on. There is no list to edit. Its code is loaded when somebody goes there.

## The fields

Every function of a page gets one object. It starts with `params` and `search`, and once the queries have answered it also has each answer under its name.

| Field               | What it says                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `who`               | Who may see it: `"signedIn"`, `"signedOut"` (sign-in and the like, and somebody signed in is sent on), `"invited"` (like `"signedIn"`, but a visitor is sent to sign up instead of sign in, because most are new, and comes back), `"anybody"`, or a permission such as `ReadStatistics`. A page for `"anybody"` or `"signedOut"` whose queries or parts need somebody signed in does not compile. A part that reads `Here` and offers those only to somebody signed in, such as a "like" on a public page, is drawn with `checksSession(Likes(h))` from `@shivaedev/client/adapters/checksSession.ts`. Everybody else sees the page for `/*`, and a visitor is sent to sign in and back. |
| `title`             | The name of the window, as text or from that object. The app's name from `index.html` follows it by itself ("Books · Shelf"), except on a finished page. The browser keeps it in its history after signing out, so leave out what only this person may read.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `view`              | `(h, { book, params, search, title, … })`, with [these](#what-a-view-gets) as well. It runs when every query has answered, and again whenever an answer changes. `session` is there when `who` proves that somebody is signed in.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `queries`           | What it reads, from `({ params, search })`: queries of `api`, or any atom that holds an `AsyncResult`. The page before it stays until they have answered, and they are read again when the address changes. `null` is a query that is not asked, and its answer is `null`: `found: search.text === undefined ? null : api.books.find.query({ text: search.text })`.                                                                                                                                                                                                                                                                                                                       |
| `params`, `search`  | A schema per part of the address. A parameter you leave out is text, and the rest of an address such as `/files/*` is `params["*"]`. A parameter that does not fit is an address without a page, and an optional field of `search` that does not fit is left out. Write the fields out: `generate` reads the file without running it, so it refuses a spread. The generator copies these schemas, so import what they use from a file without a view, such as `model.ts`. Fields of `search` are usually `Schema.optional(…)`.                                                                                                                                                            |
| `missing`           | The heading and the words when a query answers `NotFound` or that this person may not read it, in the look of the app's failures. A function of `({ params, search })` names what is missing: ``({ params }) => ({ message: `There is no ${params.name}.`, title: "Not found" })``. Without it the page for `/*` stands there.                                                                                                                                                                                                                                                                                                                                                            |
| `rejections`        | What a rejection of your own shows: ``{ Locked: ({ owner }) => `Ask ${owner}.` }``.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `state`             | What the page [remembers](https://github.com/ShivaeDev/platform/tree/main/packages/client#remember-something), with what it is at first. `queries` and `view` get it, and `set` changes it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `starts`            | A command to run, or a change of the state, once the queries have answered and with every new answer: `({ note }, before) => …`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `frame`             | What stands around the page and around its loading and `missing`: `frame((h, page, { title }) => …)` from `@shivaedev/client/ui/frame.ts`. It stays in place between two pages with the same one. It draws the `main` and the `h1`, so the page in it draws neither. A visitor never sees the app's shell, so a menu or a footer for them is in a frame. It gets `params` and `search` too, with their type written out: `{ params, title }: { readonly params: { readonly bookId: number }; readonly title: string }`.                                                                                                                                                                   |
| `description`       | For search engines and shared links.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `prerendered: true` | The build writes the page as finished HTML. It stands without the shell, has no parameters and reads nothing. It stays open, with what somebody typed, when they sign in on it, unless people have a page of their own at its address.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

### What a view gets

| Name                | What it is                                                                                                                              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `set`               | Changes the state: `.on("click", set({ open: true }))`.                                                                                 |
| `sending`, `coming` | Whether a [command](https://github.com/ShivaeDev/platform/tree/main/packages/client#send-a-command) is on its way, and what it carries. |
| `refresh`           | Reads all queries again.                                                                                                                |
| `refreshing`        | True while what is shown belongs to an earlier question or is read again.                                                               |
| `goTo`              | Leads to another page, or changes `search`. A part has it too.                                                                          |
| `session`           | Who is signed in, on a page whose `who` proves it. A part gets it as a prop.                                                            |

Write every field in the call itself: `pnpm generate` refuses a spread, because it would hide who may see the page.

A `view` that draws several things may return them as a list: `[Intro(h), Books(h)]`. What stands around the page or the part spaces them, and one that is `false` leaves the others as they are.

A page of only words has no `queries`. What it remembers is its [`state`](https://github.com/ShivaeDev/platform/tree/main/packages/client#remember-something), and a button [sends a command](https://github.com/ShivaeDev/platform/tree/main/packages/client#send-a-command) with `runs`.

`children(…)` takes elements, text, lists and `cond && element`, but no list inside a list. Where several stand or fall together, draw them in a function that returns one element, or ask twice: `children(a, isOpen && b, isOpen && c)`.

Only what draws on a canvas, follows a pointer or counts time is an `Html.component` with a `model` and an `update`. A part around it reads and gives it the answers as props, and `onPropsChange` tells it of new ones. Its `update` sends with `send` as well:

```ts
const draw = (lines: Lines) =>
	send(api.wall.draw, { lines }).pipe(Command.match({ onFailure: () => Message.Refused(), onSuccess: (saved) => Message.Answered(saved) }));
// in update:
Ticked: ($) => $.run(draw($.model.lines)),
```

A part without a state is a function. Write one when the view nests too deep. `M` stands for the messages of whoever draws it, and the type of a row comes from the query that answers it:

```ts
import type { Effect } from "effect";
import type { Html } from "effect/ui/html";

type Book = Effect.Success<ReturnType<typeof api.books.list.run>>[number];

function bookRow<M>(h: Html.H<M>, { id, title }: Book) {
	return h.li.key(`${id}`).children(h.a.attr("href", AppRoute.BookPage.href({ params: { bookId: id } })).children(title));
}
```

Two pages may have one address when one is for visitors and one for people: a landing page and the start page both at `/`. What either keeps in `search` belongs to both.

A page that moved, or whose address you change, keeps its old one, for the links in mails and bookmarks, as a redirect in `src/client/AppRoute.ts`. It does what a link to the new address does, for visitors too, and one that the new page cannot read leads to the page for `/*`:

```ts
export const AppRoute = Router.navigable(
	Route.union(
		{ ...accountRoutes, ...routes },
		Route.redirect("/b/:id", ({ id }): Page => AppRoute.BookPage({ params: { bookId: Number(id) } })),
	),
);
```

`Page` is `{ readonly _tag: string }`, and without it TypeScript finds the definition circular.

## What a screen reader and a keyboard get

A page, or its frame, draws one `h.main` with one `h.h1`, and several `h.nav` each have an `aria-label`. A story stops at `settle` where that is not so, and says what to write. The rest is there by itself: the link past the menu, the focus and the words when a page opens, loads or fails, and the heading of a page that could not be opened.

## Links and menus

`AppRoute.BookPage.href({ params: { bookId: book.id } })` is the address of a page, and a page that does not exist does not compile.

A link in a menu or a row of tabs is `pageLink`. It is marked with `aria-current="page"` where somebody is, and it is not there for whoever may not open its page.

```ts
pageLink(h, AppRoute.BooksPage).class(LINK).children("Books"),
pageLink(h, AppRoute.PullsPage, { params, current: AppRoute.isAnyOf(["RunPage"]) }).children("Pull requests"),
```

`backLink(h, AppRoute.BooksPage).children("Back")` leads back to where somebody came from, with its filter and its place in the list, past the filters chosen on this page itself, and to `BooksPage` for whoever came by a link from outside.

A link that names `search`, such as one of several filters, is marked only where exactly that is shown. `current` says on which other pages it is marked, or with a function of your own when: `current: () => search.filter === "kept"`. A link to `/admin` is marked on every page below it. The menu is a view in `src/client/MainMenu.ts`, so add a line there. A component reads where somebody is with `reads: { here: Here }`, for example a shell that steps aside on some pages: `path`, `route` and `session`, of the page before while the next is on its way. A menu in a `Dialog` closes by itself once a link in it is followed.

What is no link goes somewhere with `goTo`, such as a form once it has saved, or a box that keeps what somebody types in the address:

```ts
view: (h, { goTo, search }) =>
	h.main(
		NewBook(h, { onDone: ({ id }) => goTo(AppRoute.BookPage.href({ params: { bookId: id } }), { instead: true }) }),
		h.input.value(search.text ?? "").on("input", ({ value }) => goTo(AppRoute.BooksPage.href({ search: { text: value || undefined } }))),
	),
```

With `instead: true`, "back" does not lead to this page again, such as to a form that is saved. A `goTo` that only changes the page's own `search` does the same by itself, and the focus does not move. `search` is the new one at once, and `refreshing` says that the answers still belong to the last one. A link always adds to the history.

A `Dialog` that the address opens is a link, a field of `search` and a `goTo`:

```ts
h.a.attr("data-scroll", "false").attr("href", AppRoute.BooksPage.href({ search: { ...search, day } })).children(day),
search.day !== undefined
	&& Dialog(h, "The day", { onClose: goTo(AppRoute.BooksPage.href({ search: { ...search, day: undefined } })) }, () => [h.p(words)]),
```

The phone's "back" closes it as well, and links in it lead where they say. From a component's `update`, go somewhere with `$.run(AppRoute.BooksPage.push().pipe(Command.asNoop))`.

One screen at two addresses, such as a diary and a coach's view of it, is two pages that call the same view.

## Admin pages

An app whose accounts have roles has an admin area at `/admin`, and nothing sets it up: an overview, the people, the errors, the jobs and the sessions, each for whoever holds its permission, whatever their role is called. The permissions are in `@shivaedev/admin/permissions.ts`, so a role opens a page by listing one: `role("operator", [ReadErrors, ReadJobs])`. `pageLink(h, AppRoute.AdminPage).children("Admin")` leads there and is only shown to somebody who may open a page. A role is shown by its name as words: `super_admin` is "Super admin".

A page of your own stands in the area when its address starts with `/admin/`. It gets the frame, the heading and a place in the menu:

```ts
// src/modules/books/ReadShelves.ts, which a role in src/roles lists
export const ReadShelves = permission("shelves.read");

// src/modules/books/admin/Shelves.ts
export const Shelves = defineModule({
	middleware: permissionMiddleware(ReadShelves),
	name: "admin.shelves",
	operations: [List, Get],
	wire: adminShelvesWire,
});

// src/modules/books/client/admin/ShelvesPage.ts
export const ShelvesPage = page("/admin/shelves", {
	queries: () => ({ shelves: api.adminShelves.list.query() }),
	title: "Shelves",
	view: (h, { shelves }) => [
		Figures(h, [["Shelves", shelves.length]]),
		List(h).children(shelves.map(({ id, name }) => ListLink(h, name, { href: AppRoute.ShelfPage.href({ params: { shelfId: id } }) }))),
	],
	who: ReadShelves,
});
```

Export a module and it is served. A registration is only for services, jobs, migrations and ports. One named `admin.…` has to say who may call it, and what its queries answer is never kept on the device, because it is about other people. `/admin/shelves/:shelfId` is the page of one row: it has no entry in the menu and leads back to `/admin/shelves`.

`Figures` from `@shivaedev/kit/Figures.ts` shows numbers, with commas; a year or an order number is text, `${year}`. `Facts` says in words what is known about one thing, and `Timestamp` shows a `Date` or a `DateTime`:

```ts
Facts(h, [["Books", shelf.books.length], ["Added", Timestamp(h, shelf.addedAt)]]),
```

What there is several of stands in a `List`, also when each is only a sentence: ``List(h).children(said.map(({ id, text }) => h.p.key(`${id}`).children(text)))``. A row with buttons is ``ListItem(h, shelf.name).key(`${id}`).children(Button(…))``, which says the name before each button to somebody who cannot see the row.

The ready pages are at `/admin/overview`, `/admin/users`, `/admin/errors`, `/admin/jobs` and `/admin/sessions`. A page of your own at one of these addresses, with the same `who`, takes its place. To say more there, draw the ready list in it, or the list is gone: `PeopleList(h)` from `@shivaedev/admin/client/ui/PeopleList.ts` is everybody with an account, and `ErrorList(h, { beside })` from `@shivaedev/admin/client/ui/ErrorList.ts` can say more about each error:

```ts
export const ErrorsPage = page("/admin/errors", {
	title: "Errors",
	view: (h) => ErrorList(h, { beside: AboutError }),
	who: ReadErrors,
});

// `errorId` is the id that the database gave the error. It is drawn beside every error, so it asks once for all of them.
export const AboutError = part("AboutError", {
	props: { errorId: Schema.String },
	queries: () => ({ complaints: api.adminComplaints.list.query() }),
	view: (h, { complaints, errorId }) => {
		const about = complaints.filter((each) => each.errorId === errorId);
		return about.length > 0 && List(h, "What people said").children(about.map(({ id, text }) => h.p.key(id).children(text)));
	},
	who: ReadComplaints,
});
```

## Reading in a part of a page or a menu

`part` reads for a part: `part("SpacesMenu", { queries: () => ({…}), view: (h, { spaces }) => … })`, drawn with `SpacesMenu(h)`. With `props: { bookId: Schema.Int }`, `queries: ({ bookId }) => …` is drawn with `BookName(h, { bookId })`. A page waits for all of its `queries`, so what is slow and beside the point, such as a list of similar books, belongs in a `part`. So does a query that needs the answer of another one: the view around it gives that as a prop.

A part that stands there while its query is on its way, or that shows the failure itself, asks for the result:

```ts
import { asResult } from "@shivaedev/client/ui/asResult.ts";

queries: () => ({ here: asResult(api.wall.here.query()) }),
view: (h, { here }) => h.p(AsyncResult.getOrElse(here, () => 0), " people are here"),
```

A part that only some may see says `who`, like a page: `part("Statistics", { …, who: ReadStatistics })`. Everybody else gets nothing there, and nothing is read for them. The browser draws the part, so its queries ask for the permission as well, or it does not compile. A part without `who` that reads what only some may read has to stand on a page, or in a part, whose `who` is that permission.
