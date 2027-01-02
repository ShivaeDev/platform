# The form in any Effect UI app

The form also works in an app that has Effect and Effect UI and no session, server or contract of Platform. Install `@shivaedev/form` and `@shivaedev/kit`. npm brings more packages of Platform with them, and the built page contains nothing of their servers.

An app that uses `sessionApp` has all of this already and needs nothing from this page.

```ts
import { Context, Effect, Layer, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { BrowserHost, Html } from "effect/ui/html";
import { form } from "@shivaedev/form/ui/form.ts";
import { formLayer } from "@shivaedev/form/ui/formLayer.ts";
import "@shivaedev/kit/kit.css";

const Book = Schema.Struct({ pages: Schema.NullOr(Schema.Int), title: Schema.NonEmptyString });

class Library extends Context.Service<Library, { readonly add: (book: typeof Book.Type) => Effect.Effect<void> }>()("Library") {
	static readonly layer = Layer.succeed(this, { add: ({ title }) => Effect.log(`Added ${title}`) });
}

const addBook = { name: "addBook", payload: Book, run: (book: typeof Book.Type) => Library.use(({ add }) => add(book)) };
const AddBook = form(addBook);

const App = Html.component({ message: Schema.Never, model: Schema.Null, name: "App" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.main(h.h1("Books"), AddBook(h, { says: "Added" })),
});

const layers = [formLayer({ person: "everybody" }), Library.layer, AtomRegistry.layer] as const;
BrowserHost.mount(App, {}, document.body).pipe(Layer.provide(layers), Layer.launch, Effect.runFork);
```

`run` is any Effect. What it asks for, such as `Library`, has to be provided where the page is mounted or on a component around the form, or the app does not compile. Where a save changes what a query of Effect UI shows, end `run` with `Effect.tap(() => Query.invalidate(BooksTag))`.

`AtomRegistry.layer` is where the form reads the choices of a field, which may come from any atom that holds an `AsyncResult`. An app that reads atoms on its pages has it there already. Give it once, where the page is mounted, and not in a Layer that is built anew when somebody signs in.

Everything else about forms, such as editing a record, longer texts and choices, is in the [README](https://github.com/ShivaeDev/platform/blob/main/packages/form/README.md).

## Say whose text it is

What somebody typed stays on the device until it is saved, [for a week at most](https://github.com/ShivaeDev/platform/blob/main/packages/form/README.md#what-stays-on-the-device), and `person` says whose it is. An app without accounts has one word for everybody. Where people sign in, give the Layer to the component around all pages, which knows who is there:

```ts
const App = Component.provide(AllPages, { key: (_, { userId }) => userId, layer: (userId) => formLayer({ person: userId }) });
```

Here `userId` stands in the model of `AllPages`, and is `null` while nobody is signed in. From a prop it is `key: ({ userId }) => userId`. When it changes, the text of the person before is removed from the device.

- **Write the `key`.** A plain function of the props is built once, and the next person would see what the one before typed.
- **Give the Layer once, around all pages and the sign-in.** A second one with another `person` removes what the first one keeps. One around a single page ends a save when somebody leaves that page.
- While you don't know yet who is there, draw no form. When your server ends a session, keep `userId` and ask for the password again, because `null` removes what they were typing.

## What people read when a save fails

An error with a `field` and a `message` stands beside that field. Give it one where it has none: `Effect.mapError(({ message }) => new TitleTaken({ field: "title", message }))`.

Every other failure is told in a corner at the edge of the page, which draws itself. An error with a `_tag` and a `message` is told in its own words, and a lost connection in ours. A crash, a timeout or an error without words reads "Something went wrong. Try again.", and the log of Effect says why.

## Make it look like your app

The form is light until your CSS says `:root { color-scheme: dark }`, or `light dark` for a page that follows the device. Your own colors have [the names of shadcn](https://github.com/ShivaeDev/platform/tree/main/packages/kit#set-it-up) and are complete colors: `--primary: #0f766e` and not `175 77% 26%`. The words on `--primary` turn black or white by themselves.

A form in a dialog stands in the `Dialog` of `@shivaedev/kit`. The browser's own modal dialog would lie over the corner.
