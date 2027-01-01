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

### Remember something

`state` is what a page remembers, with what it is at first. `queries` and `view` get it, and `set` changes it:

```ts
const ListPage = page("/", {
	queries: ({ limit }) => ({ notes: api.notes.list.query({ limit }) }),
	state: { limit: 20, open: identity<Note | null>(null) },
	title: "Notes",
	view: (h, { limit, notes, open, set, title }) =>
		h.main(
			h.h1(title),
			notes.map((note) =>
				Button(h, note.title)
					.key(`${note.id}`)
					.on("click", set({ open: note })),
			),
			notes.length >= limit && Button(h, "Older notes").on("click", set({ limit: limit + 20 })),
			open !== null && Dialog(h, open.title, { onClose: set({ open: null }) }, () => h.p(open.body)),
		),
	who: "signedIn",
});
```

Write a field that starts as `null` or `[]` with its type, as above: `identity` is from `effect`. A field that a slow answer changes takes a function, which gets what the field holds by then: `set({ added: (before) => [...before, id] })`. `set({ … }, command)` starts a command of Effect UI as well, such as one that moves the focus.

When the state changes what `queries` asks, the last answer stays on the screen until the next one is there, and `refreshing` is true. When the next one fails, it stays as well. So count from what is on the screen, as "Older notes" does: the button is still there, and pressed again it asks again. `null` is a query that is not asked yet, and its answer is `null`. A list of queries has a list of answers. `rested` asks once somebody has stopped typing:

```ts
import { rested } from "@shivaedev/client/ui/rested.ts";

queries: ({ typed }) => ({ found: typed.length < 2 ? null : rested(api.notes.search.query({ text: typed })) }),
```

Any other atom in `queries` gives its value. So what has to be open while a page shows it, such as the microphone, is an atom that Effect closes when nobody reads it any more:

```ts
const listening = Atom.make(Effect.acquireRelease(openMicrophone, (microphone) => microphone.close)).pipe(Atom.setIdleTTL(0));

queries: ({ listens }) => ({ microphone: listens ? listening : null }),
```

Who comes back to a page with "back" finds the state as they left it. It is kept in the memory of the open app and never written to the device, so a reload starts afresh.

### A part of a page

`part` has a name and the fields of a page that make sense for a part, `queries`, `rejections`, `state` and `view`. It is drawn with what it needs:

```ts
import { part } from "@shivaedev/client/ui/part.ts";

export const NoteCount = part("NoteCount", {
	props: { listId: Schema.String },
	queries: ({ listId }) => ({ notes: api.notes.list.query({ listId }) }),
	view: (h, { notes }) => h.span(`${notes.length} notes`),
});

// in a view
NoteCount(h, { listId });
```

A part is also how a long list stays quick: with a part around each row, a change draws one row and not all of them. That is worth it from about a hundred rows on. Below that a row is a function that returns an `h.li`. A part that has a `contract` or `who` puts an element around what it draws, so it cannot be the `li` or `tr` itself.

Everything else of the page is there before the part has its answers. With other props it asks again and shows nothing of the last answer meanwhile, so nobody reads one note under the name of the next. What a person types into a search belongs into the `state` of the page, where the last results stay until the next ones are there. The state of a part stays with other props: give it a `key` where that should start afresh as well. `events` names what a part tells the view around it, which listens with `onEmit`. A press sends one, and `set({ … }, Event.Picked({ id }))` changes the part as well.

A query in `asResult` from `@shivaedev/client/ui/asResult.ts` holds nothing up: its answer is the `AsyncResult`, for a view that says itself what it shows until then and when it fails.

`starts` runs a command or a list of them, or changes the state, when the answers are there and again with every new one. `before` is what they were then, and `undefined` at first:

```ts
starts: ({ note }, before) => note.id !== before?.note.id && send(api.notes.markSeen, { id: note.id }, { silent: true }),
```

A refusal shows the message that its error brings. `rejections` on a page, a part or a `send` puts other words in its place, by the name of the error: `rejections: { NoteLocked: ({ owner }) => `Ask ${owner} to unlock it.` }`. On a page or a part they are for what it reads, and on a `send` for that command.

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

A finished page may have live parts. The build writes each of them as it looks before anything is known: a query in `asResult` and the session of `auth` are an `Initial` then, and both are asked once the page is open in a browser.

A finished page is the same for everybody, so it stays open when somebody signs in or [becomes a guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) on it, with what they typed, unless people have a page of their own at that address. Its parts then read as that person. When they sign out, the next visitor gets it empty. A form on it keeps no draft over a reload. Every other page is made anew for the person who signs in.

The build writes the pages for visitors too, such as sign-in, and what somebody has typed there stays when the app starts. The `title` and the `description` of a page are what a [shared link](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages) shows. `linkPreview: { title, description }` gives the link other words, also on a page that is not finished, such as [an invitation](https://github.com/ShivaeDev/platform/tree/main/packages/build#the-preview-of-an-invitation). A page that crashes, or a finished page with a parameter in its address, stops the build and is named.

### Light and dark

`Theme` holds what a person chose: `"light"`, `"dark"` or `"system"`. A component reads it with `reads: { theme: Theme }` and changes it with `$.run(Theme.set("dark"))`, and every open page of the browser turns. The [build guide](https://github.com/ShivaeDev/platform/tree/main/packages/build#light-and-dark) shows the line in `index.html` that belongs to it.

### Work in somebody else's data

A coach opens a client's diary. A module whose [`subject`](https://github.com/ShivaeDev/platform/tree/main/packages/identity/docs/acting-for-others.md) is a `delegatedSubject` has no operations until you say whose data you mean: `api.diary.mine` or `api.diary.of(person)`. A part takes the person as a prop, and the page says who that is:

```ts
const Entries = part("Entries", {
	props: { person: Schema.String },
	queries: ({ person }) => ({ entries: api.diary.of(person).entries.query() }),
	view: (h, { entries, person }) =>
		entries.map(({ id, title }) => Button(h, `Remove ${title}`, { runs: send(api.diary.of(person).remove, { id }) }).key(id)),
});

// on her own page, and on a client's
Entries(h, { person: session.user.id });
Entries(h, { person: params.clientId });
```

A part that reads another person's data than before starts anew, so nothing of one client stands under the name of the next. A form that writes for somebody is made with `formFor((person) => api.diary.of(person).write, …)` from `@shivaedev/form/ui/formFor.ts` and drawn with `EntryForm(h, { ...entry, person })`.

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
				action: { label: "Undo", runs: send(api.notes.restore, { note }, { says: "It is back." }) },
				message: `Deleted ${note.title}`,
			}),
		},
	),
	variant: "destructive",
});
```

`says` puts a notice in the corner of the page: words, or a function that gets the answer and returns words, or a `message` with an `action`. An action has an `href`, or `runs` what `send` made. A refusal is told by itself, right below the control that was pressed, and in the corner when that has gone. `silent: true` keeps quiet about what nobody asked for, such as noting that a note was seen, so a control does not take it.

A lost connection is always told in the corner. Everything that could not be sent shares one notice, and its Retry sends all of it, except what the person has since set to something else. Where the connection broke after a command was sent, nobody knows whether the server did it, so the notice says that it may have worked. Retry can then do it twice: let the page make the id of what it adds, so the server takes a second one for the same. After four seconds without a connection a notice says that the page may be out of date, and it goes when there is one again.

In place of a contract's command, `send` takes a function that returns an Effect, for what the browser does or for several commands in a row:

```ts
const tickAll = ({ ids }: { readonly ids: readonly number[] }) => Effect.forEach(ids, (id) => api.notes.tick.run({ id }));

Button(h, "Tick all", { onDone: set({ open: null }), runs: send(tickAll, { ids }) });
```

Retry runs the whole function again, so keep out of it what works only once, such as stopping a recording. A function that answers with another `send` leads on to it, and one that fails with `Dismissed` from `@shivaedev/client/ui/Dismissed.ts` says nothing, for somebody who closed a picker without choosing.

Somebody whose first answer was not sent may give another one. `about` says what both are about, so the later one takes the failure away, and its Retry cannot bring the older answer back:

```ts
send(api.films.answer, { id, value }, { about: id });
```

`onDone` gets the answer. In a page or a part it arrives even when the button has gone by then, or when Retry brought the answer.

`sending` says whether a command is on its way, with this in its input where you give that. It is so until the queries show what the command did, so a row leaves at once, and comes back by itself when the server refuses:

```ts
view: (h, { notes, sending }) => h.ul.children(...notes.filter(({ id }) => !sending(api.notes.remove, { id })).map(row)),
```

A `Switch` turns at once and stays so until the query says it. Words beside it that repeat what it says, such as "On", lag behind unless they follow `sending` too.

A list of children holds no other list, so spread what comes from a `map`: `(close) => [h.h2("Notes"), ...notes.map(row)]`. The compiler only says so at the end of a long message.

`coming` has the inputs of a command that is on its way, the oldest first, for just as long. Use it for what is to show before the server has it, such as a name that is being added or an order that is being saved. Nothing has to be taken back when the server refuses:

```ts
view: (h, { coming, entries }) => h.ul.children(...entries.map(row), ...coming(api.shopping.add).map(({ name }) => h.li(name))),
```

Where the page makes the id of what it adds, `coming(api.shopping.add, entries)` leaves out what is among the entries already. A line that adds with Enter and is empty at once for the next name:

```ts
state: { typed: "" },
view: (h, { sending, set, typed }) => {
	const name = typed.trim();
	return h.form.children(
		Input(h, "Add to the list")
			.value(sending(api.shopping.add, { name }) ? "" : typed)
			.on("input", ({ value }) => set({ typed: value })),
		Button(h, "Add", {
			disabled: name === "",
			onDone: set({ typed: (now) => (now.trim() === name ? "" : now) }),
			runs: send(api.shopping.add, { name }),
		})
			.key(name)
			.attr("type", "submit"),
	);
},
```

A name that the server refused stands in the field again.

A form of [`form`](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme) that is being saved counts as well, for both.

`tell` puts a notice there that no command of this person caused, such as what somebody else did, and takes it back with `null`. The first word is what it is about, and there is one notice about each thing:

```ts
import { tell } from "@shivaedev/client/ui/tell.ts";

starts: ({ invitation }) =>
	tell("invitation", invitation && { action: { href: "/lists", label: "Show" }, message: `${invitation.from} shares a list.` }),
```

Something else than the sign-out can end a session, such as a page that deletes the account. Put `endsSession` from `@shivaedev/client/ui/endsSession.ts` around what the command runs. The person lands on `/`, and a notice there shows the words you give:

```ts
const remove = (proof: Proof) => endsSession(auth, api.account.delete.run(proof), "Your account is deleted.");

Button(h, "Delete my account", { runs: send(remove, proof) });
```

`notices` on `sessionApp` says how they look and where they are. Each part takes the element you draw. A notice goes when a finger swipes it to either side, and follows the finger if its look has `translate: var(--toast-swipe-movement-x, 0px)`:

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

A page that crashes says so in its place, below the app's menu, and offers another try. The host hears of every crash, also of a component deep in a page. A `part` that crashes says so in its own place, and the page around it stays. A component of your own leaves its place empty, so give one that may fail a `fallback` where you draw it.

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

A part of a package names the contract that it needs, and gets the app's own client of it as `api`. `sessionApp` does not compile in an app that has not named that contract in `connect`:

```ts
export const Greetings = part("Greetings", {
	contract: Hello,
	queries: ({ api }) => ({ words: api.greet.query() }),
	view: (h, { api, words }) => [h.p(words), Button(h, "Say hello", { runs: send(api.hello) })],
});

// in the app
view: (h, { title }) => [h.h1(title), Greetings(h)],
```

What the app hands in is in `props`, as for any part.

## Install

```sh
pnpm add @shivaedev/client effect better-auth
```

Leave `better-auth` out when you bring a sign-in of your own.
