# @shivaedev/client

What an app does in the browser before it draws anything: it knows who is signed in, asks the host again after the phone was locked, and says in plain words why a call failed. [`@shivaedev/react`](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme) stands on it, so an app with React screens uses most of it without noticing. An app on [Effect UI](#open-an-app-on-effect-ui) starts here.

```ts
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";

export const auth = makeAuth();
```

`auth.session` is the session as an atom, and `auth.actions` has everything a person can do with their account: `signIn`, `signUp`, `signOut` and the changes of name, email and password.

## Know who is signed in

`auth.session.atom` holds the session, or `null` when nobody is signed in. While the check has no answer it keeps trying, and the atom reads as waiting. A failed check never signs anybody out. Whoever signs in or out on one page of a browser does so on all its open pages.

| What happens                       | The atom                                                     |
| ---------------------------------- | ------------------------------------------------------------ |
| The app opens without a connection | The session of the last visit, waiting                       |
| The person comes back to the app   | The same session, waiting, until the host has answered again |
| They signed out on another device  | `null`, once the host has answered                           |

## Use a sign-in of your own

`authSession` from `@shivaedev/client/authSession.ts` does the same for any Effect that reads a session, so an app without Better Auth keeps the retries and the memory:

```ts
import { authSession } from "@shivaedev/client/authSession.ts";

export const session = authSession(readSession);
```

`readSession` succeeds with the session or with `null`. It fails only when it could not find out.

## Open an app on Effect UI

A `page` says its address, who may see it, what it reads and what it draws. `sessionApp` shows it, sends a visitor to sign in and back again, and keeps one person's data from the next.

```ts
import { Effect, Layer, Schema } from "effect";
import { Route, Router } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";

export const AppRoute = Router.navigable(
	Route.union({
		ListPage: Route.make("/"),
		MissingPage: Route.make("/*"),
		NotePage: Route.make("/notes/:id", { params: { id: Schema.NumberFromString } }),
		SignInPage: Route.make("/sign-in"),
	}),
);
export const { api, client } = connect({ notes: Notes });

const ListPage = page("/", {
	queries: () => ({ notes: api.notes.list.query() }),
	title: "Notes",
	view: (h, { notes, title }) =>
		h.main(
			h.h1(title),
			notes.map((note) =>
				h.a
					.key(`${note.id}`)
					.attr("href", AppRoute.NotePage.href({ params: { id: note.id } }))
					.children(note.title),
			),
		),
	who: "signedIn",
});

const NotePage = page("/notes/:id", {
	params: { id: Schema.NumberFromString },
	queries: ({ params }) => ({ note: api.notes.get.query(params) }),
	rejections: { NoteLocked: ({ owner }) => ({ message: `Ask ${owner} to unlock it.` }) },
	title: ({ note }) => note.title,
	view: (h, { note, title }) => h.main(h.h1(title), h.p(note.body)),
	who: "signedIn",
});

const MissingPage = page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" });

export const app = sessionApp(AppRoute, {
	auth: makeAuth(),
	client,
	pages: { ListPage, MissingPage, NotePage, SignInPage },
	shell: (h, shown) => h.div(h.nav.attr("aria-label", "Main").children(pageLink(h, AppRoute.ListPage).children("Notes")), shown),
});

openApp(app).pipe(Layer.launch, Effect.runFork);
```

An app from `pnpm create @shivaedev/app` writes only the pages. `pnpm generate` finds them and makes their routes, the contracts and the list of pages, and each page's code is loaded when somebody goes there. [Pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) has everything that a page can say, and how links, filters in the address and sheets work.

A route without a page does not compile, and neither does a page that reads for somebody signed in and lets visitors in. The page for `/*` is what somebody sees at an address that leads nowhere, or where they lack the permission.

The next page opens when its queries have answered, and the page before it stays until then. The queries start as soon as a finger or the pointer is on a link to the page. A read that fails says so in its place, with Retry where another try can help. When its last answer is still on the screen, that stays and a notice tells the failure.

A part of a page, or a menu, reads with `queryView`:

```ts
import { queryView } from "@shivaedev/client/ui/queryView.ts";

export const NoteCount = queryView({
	name: "NoteCount",
	queries: () => ({ notes: api.notes.list.query() }),
	view: (h, { notes }) => h.span(`${notes.length} notes`),
});
```

A page draws it with `NoteCount(h, {})`. One with `queries: ({ id }: { readonly id: number }) => …` gets `props: { id }` where it is drawn. When those change, such as the text of a search, the last answer stays until the next one is there, so give it a `key` where new props mean another thing. What `view` gets has a `refresh` message for a button, and `refreshing`. `events` names what the view can tell the component around it, which listens with `onEmit`. A query that can fail with a rejection of your own compiles once `failures` says what each one shows.

A component with a model of its own reads a query with `live`, and it stays up to date for as long as it is on the screen:

```ts
const Mine = live(api.notes.list);

export const Count = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Count",
	reads: { mine: { provider: Mine, select: () => undefined } },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.p(`${Option.getOrElse(AsyncResult.value(h.reads.mine), () => []).length} notes`),
});
```

`frame` on a page stands around it, such as a menu beside several pages, and stays in place when somebody goes from one of them to the next. `leadsTo` is for an address that only sends people on, and where it gives `undefined` stands the page for `/*`:

```ts
import { leadsTo } from "@shivaedev/client/ui/pages.ts";

// among the pages of sessionApp
SettingsPage: leadsTo((session) => (session === null ? undefined : "/settings/mail")),
```

A component that needs to know where somebody is, such as a shell that steps aside on a page that takes the whole window, reads `Here` from `@shivaedev/client/ui/Here.ts`: it has the `path`, the `route` and the `session`. A shell that puts its menu beside the page on a computer asks `atComputer` from `@shivaedev/client/ui/atComputer.ts` among its subscriptions. It answers with `true` in a window of at least 1024 px with a mouse, and again whenever that changes:

```ts
subscriptions: () => [atComputer((wide) => ShellMessage.Resized({ wide }))],
```

`SignOut` signs somebody out. An app has a page at `/sign-in`, and one at `/sign-up` if somebody new may join.

### A page that is there before JavaScript

`prerendered: true` is for a page that everybody may read, such as "about us". The build writes it as finished HTML, so it shows at once and a search engine finds it. Two pages may share one address when one is for visitors and the other for people:

```ts
const WelcomePage = page("/", {
	description: "Notes that everybody at home can read.",
	prerendered: true,
	title: "Notes for your household",
	view: (h, { title }) => h.main(h.h1(title)),
	who: "anybody",
});

// among the pages of sessionApp, each with its own Route.make("/")
ListPage,
WelcomePage,
```

These pages stand outside the `shell`. Somebody who is signed in and comes back to `/` sees the visitors' page for the moment that theirs needs. An installed app opens on sign-in instead. Switch it on with one file, `src/client/prerender.ts`, that exports the pages of the app you made with `sessionApp`:

```ts
import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { app } from "#client/app.ts";

export const prerender = prerenderApp(app);
```

The build writes the pages for visitors too, such as sign-in, and what somebody has typed there stays when the app starts. The `title` and the `description` of a page are what a [shared link](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages) shows. A page that crashes, or a finished page with a parameter in its address, stops the build and is named.

### Light and dark

`Theme` holds what a person chose: `"light"`, `"dark"` or `"system"`. A component reads it with `reads: { theme: Theme }` and changes it with `$.run(Theme.set("dark"))`, and every open page of the browser turns. The [build guide](https://github.com/ShivaeDev/platform/tree/main/packages/build#light-and-dark) shows the line in `index.html` that belongs to it.

### Send a command

A button of [`@shivaedev/kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme) runs a contract's command by itself. `send` gives it the command with its input:

```ts
import { send } from "@shivaedev/client/ui/send.ts";

Button(h, "Delete", {
	asks: { description: "You can bring it back for a week.", title: "Delete the note?" },
	runs: send(
		api.notes.remove,
		{ id },
		{
			says: (note) => ({
				action: { label: "Undo", run: api.notes.restore.run({ note }) },
				message: `Deleted ${note.title}`,
			}),
		},
	),
	variant: "destructive",
});
```

`says` puts a notice in the corner of the page. A command that fails does so by itself, with Retry when the server was out of reach. A rejection of a field shows its words. A command that can fail with another rejection of your own compiles once `failures` says what each one shows: `"message"` for the server's words, `"silent"`, or a function that returns a `message`.

A component that sends a command in its `update`, such as one that saves what somebody drags, makes it once with `sends`, which takes the same options:

```ts
import { sends } from "@shivaedev/client/ui/sends.ts";

const move = sends(api.notes.move);

// in update
Dropped: ($, { id, place }) => $.run(move({ id, place })),
```

Notices also stand on the pages of a visitor, whose browser connects to your server only once a page of theirs reads or sends something. The command goes through and its notice appears even when the person leaves the page meanwhile. Pass `onSuccess` and `onFailure` to `sends` to hear of the answer in the component, and `silent: true` when the component shows every failure itself. Once the component has gone, a silent failure is told in the corner after all, because nobody else would.

Something else than the sign-out can end a session, such as a page that deletes the account. Put `endsSession` from `@shivaedev/client/ui/endsSession.ts` around what the command runs. The person lands on `/`, and a notice there shows the words you give:

```ts
const { name, run } = api.account.delete;
const remove = sends({ name, run: (proof: Parameters<typeof run>[0]) => endsSession(auth, run(proof), "Your account is deleted.") });
```

`notices` on `sessionApp` says how they look and where they are. Each part takes the element you draw:

```ts
notices: {
	place: "notices",
	view: (h, { action, answer, kind, message, parts }) =>
		parts.root(h.div.class(kind)).children(
			parts.message(h.p).children(message),
			answer !== undefined && parts.answer(h.p).children(answer),
			action !== undefined && parts.action(h.button).disabled(action.pending).on("click", action.press).children(action.label),
			parts.dismiss(h.button).children("Dismiss"),
		),
},
```

A page that is open while you deploy keeps running the old version, and a notice offers Reload. You write nothing for it, and nobody loses what they were doing, because the page never reloads by itself. What the new server no longer answers says that the page is out of date and offers Reload in place of Retry. In an [installed app](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/page-updates.md) the notice offers the page that the phone has downloaded, or the newer version in the store. `about` in `view` is `"newVersion"` for this notice.

A page that crashes says so in its place, below the app's menu, and offers another try. The host hears of every crash, also of a component deep in a page. Such a component leaves its place empty, so give one that may fail a `fallback` where you draw it.

`failure` on `sessionApp` draws what crashed or could not be read, for a whole page or a part of one, and `loading` draws what is still on its way:

```ts
failure: (h, { heading, message, retry, retryLabel, retrying, whole }) => {
	const words = h.p.attr("role", "alert").children(message);
	const again = retry !== undefined && h.button.on("click", retry).disabled(retrying).children(retryLabel);
	return whole ? h.main(heading !== undefined && h.h1(heading), words, again) : h.div(words, again);
},
loading: (h) => h.p.attr("role", "status").children("One moment…"),
```

There is no `retry` where another try brings the same answer, and `retryLabel` is "Retry" unless the page is too old for the server. A shell that reads `Opening` can show a bar while the next page is on its way.

A package that belongs to whoever is signed in joins the app as one of the `parts` of `sessionApp`. `warm` names what it keeps loaded for them, and `beforeSignOut` runs while they are still signed in. `beside` draws something on every page, such as a question that opens by itself, and `besideCrash` draws below a page that broke. A part of the phone, such as its notifications, joins by itself when the phone's page starts with it.

When a button or a row goes away with its own press, the focus goes to what stood beside it, or to that part of the page, so somebody with a keyboard or a screen reader does not start again at the top. You write nothing for it.

## Write a part for several apps

A panel of a package needs a contract of the app around it. `contractView` finds it, and `sessionApp` does not compile in an app that has not named that contract in `connect`:

```ts
import { contractView } from "@shivaedev/client/ui/contractView.ts";

export const Greetings = contractView("Greetings", Hello, (h, api) => Words(h, { props: { api } }));

// in the app
h.main(h.h1(title), Greetings(h));
```

Anything that the app hands in is the third argument of the view and the second of the part.

## Install

```sh
pnpm add @shivaedev/client effect better-auth
```

Leave `better-auth` out when you bring a sign-in of your own.
