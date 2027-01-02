# @shivaedev/client

What runs in the browser of an app on [Effect UI](https://effect.website): it knows who is signed in, opens the pages, remembers what a page is told to remember, sends commands, and tells people in plain words what went wrong. An app from `pnpm create @shivaedev/app` has it set up, and you write only pages. [Pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) shows how: the address, who may see it, queries, parts and links. This page is about what a page does beyond that, and about the app around it.

An app whose screens are React [uses it through `react`](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme).

## Open the app

`sessionApp` puts the pages together. It shows a visitor the page to sign in and leads them back afterwards, and nothing of one person is left for the next:

```ts
// src/client/app.ts
import { accountPages } from "@shivaedev/account/accountPages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { client } from "#client/api.ts";
import { auth } from "#client/auth.ts";
import { Shell } from "#client/Shell.ts";
import { signedOutLook } from "#client/signedOutLook.ts";
import { pages } from "#generated/client/pages.ts";

export const app = sessionApp(AppRoute, {
	auth,
	client,
	pages: { ...accountPages(AppRoute, signedOutLook), ...pages },
	shell: (h, page) => Shell(h, { slots: { page } }),
});
```

`pnpm generate` writes `routes`, `pages` and `contracts`. `AppRoute` is `Router.navigable(Route.union({ ...accountRoutes, ...routes }))`, `auth` is `makeAuth()` from `@shivaedev/client/adapters/makeAuth.ts`, and `connect({ ...contracts, account: Account })` from `@shivaedev/client/ui/connect.ts` gives `client` and the `api` that pages use. `openApp(app).pipe(Layer.launch, Effect.runFork)` in `main.ts` opens it. The [starter](https://github.com/ShivaeDev/platform/tree/main/examples/starter/src/client) has all of these files.

## Know who is signed in

A page gets the `session` in its `view`. A component outside of a page, such as the shell, reads `Here` from `@shivaedev/client/ui/Here.ts` with `reads: { here: Here }`. It has the `session`, the `path` and the `route`.

`Button(h, "Sign out", { runs: SignOut.make() })`, with `SignOut` from `@shivaedev/client/ui/SignOut.ts`, signs somebody out. When something else ends the session, such as a page that deletes the account, put `endsSession` from `@shivaedev/client/ui/endsSession.ts` around it. They land on `/` and read your words there:

```ts
function remove(proof: Proof) {
	return endsSession(auth, api.account.delete.run(proof), "Your account is deleted.");
}

Button(h, "Delete my account", { asks, runs: send(remove, proof), variant: "destructive" });
```

## Remember something

`state` is what a page or a part remembers, with what it is at first. `queries` and `view` get it, and `set` changes it:

```ts
import { identity } from "effect";

export const ListPage = page("/", {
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

`set` and `goTo` do nothing by themselves: a press gives back what should happen. `() => set({ open: true })` works, and `() => { set({ open: true }); }` compiles and does nothing, so `pnpm lint` reports it.

`identity` gives a field that starts as `null` or `[]` its type. A field that a slow answer changes takes a function, because somebody may have changed it meanwhile: `set({ added: (before) => [...before, id] })`.

When the state changes what `queries` asks, the last answer stays on the screen until the next one is there, and `refreshing` is true. A part that gets other props shows nothing until it has their answer, so keep what somebody types into a search in the `state` of whatever asks for it. `rested` asks once somebody has stopped typing:

```ts
import { rested } from "@shivaedev/client/ui/rested.ts";

queries: ({ typed }) => ({ found: typed.length < 2 ? null : rested(api.notes.search.query({ text: typed })) }),
```

Who comes back with "back" finds the state as they left it, and a reload starts afresh. What a link should be able to say, such as a filter, belongs into `search` of the address instead.

The state of a part stays when it gets other props, so give it a `key` among them where it should start afresh: `Comment(h, { ...comment, key: comment.id })`. In a list of more than about a hundred rows, a part around each row keeps a change quick, because only that row is drawn again. What a part has to tell the page is an event:

```ts
const Event = UiSchema.TaggedEnum({ Picked: { id: Schema.Int } });

export const Finder = part("Finder", {
	events: Event,
	queries: () => ({ notes: api.notes.list.query() }),
	state: { picked: false },
	view: (h, { notes, set }) =>
		notes.map(({ id, title }) =>
			Button(h, title)
				.key(`${id}`)
				.on("click", set({ picked: true }, Event.Picked({ id }))),
		),
});

// in the view of the page
Finder(h, { onEmit: { Picked: ({ id }) => set({ id }) } });
```

`starts` runs a command, or changes the state with `set`, when the answers are there and again with every new one. A change of the part's own `state` does not run it: what a press starts goes into `set` or `runs`. Compare with `before`, which is `undefined` at first, or it runs each time:

```ts
starts: ({ note }, before) => note.id !== before?.note.id && send(api.notes.markSeen, { id: note.id }, { silent: true }),
```

To put the focus on something, give it a ref and run Effect's `HtmlCommand` after the change that draws it. `Html` and `HtmlCommand` come from `effect/ui/html`, and a ref finds only what the same page or part draws:

```ts
const Title = Html.ref("Title", "input");

Button(h, "Rename").on("click", set({ renames: true }, HtmlCommand.Focus.make({ ref: Title }))),
renames && Input(h, "Title").ref(Title),
```

`HtmlCommand.ScrollIntoView.make({ ref })` scrolls. Once, when the page opens: `starts: (_, before) => before === undefined && HtmlCommand.Focus.make({ ref: Title })`.

### Keep a secret out of the next start

The browser keeps what somebody's page looked like, and it stands there while the app starts the next time. Put `data-shown-once` on a text that they may read only now, such as a backup code, and a page that shows it is not kept:

```ts
h.code.attr("data-shown-once", "").children(backupCode),
```

### Follow the time and the window

The time and the window are among the `queries` too, and never keep the page waiting:

```ts
import { AtComputer } from "@shivaedev/client/ui/AtComputer.ts";
import { now } from "@shivaedev/client/ui/now.ts";

queries: () => ({ computer: AtComputer, round: api.rounds.current.query(), time: now }),
view: (h, { computer, round, time }) => [h.p(minutesLeft(round.endsAt, time)), computer && Invitation(h)],
```

- **`now`** is the time in milliseconds and moves on when the minute turns, `everySecond` beside it when the second does. In between it stands still, so what just happened can lie after it. It is for what the screen says: a query with `now` in its input asks the server again at every turn, and the moment when something happened is one to [read at the press](#run-something-of-your-own). "5 minutes ago" is [`Ago`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#all-controls) of the kit. The person's day and whether something is over come from the server, whose queries [follow midnight](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md#ask-which-day-it-is-for-them) and [the moment something ends](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer).
- **`AtComputer`** is true in a wide window with a mouse, where the `computer:` classes apply. A class is enough where only the look changes. Put what comes and goes beside the rest, as `computer && Invitation(h)` does: a form that gets another parent when somebody narrows the window loses what was typed.

## Send a command

`send` gives a control of [`kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#say-what-a-press-does) the command with its input. The control asks first, waits for the answer and says what went wrong. What `says` returns stands in the corner of the page once it has worked:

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

`says` is also only words, and an `action` may lead somewhere with `href`. A refusal shows the message of its error; ``rejections: { NoteLocked: ({ owner }) => `Ask ${owner} to unlock it.` }`` puts other words in its place. `silent: true` is for what nobody asked for, such as noting that a note was seen.

**A second try can do it twice.** When the connection breaks after a command was sent, nobody knows whether the server did it, and the notice offers "Try again". Let the page make the id of what it adds, so that the server takes the second one for the same.

**A second try can also bring an older answer back,** when somebody has given another one meanwhile. `about` says what both are about, and the later one then takes the place of the first. A box or a choice of `kit` does this by itself:

```ts
send(api.films.answer, { id, value }, { about: `film-${id}` });
```

### Run something of your own

In place of a contract's command, `send` takes a function that returns an Effect, for what the browser does or for several commands in a row:

```ts
function tickAll({ ids }: { readonly ids: readonly number[] }) {
	return Effect.forEach(ids, (id) => api.notes.tick.run({ id }));
}

Button(h, "Tick all", { onDone: set({ open: null }), runs: send(tickAll, { ids }) });
```

Write it outside the view. A second try runs the whole function again, so let what works only once, such as stopping a recording or reading the moment of the press, return another `send` made of its result: `() => Effect.map(Clock.currentTimeMillis, (at) => send(api.notes.start, { at }))`. Retry then sends only that one, and `sending` and `coming` count it under its own name. A function that fails with `Dismissed` from `@shivaedev/client/ui/Dismissed.ts` says nothing, for somebody who closed a picker without choosing.

### Show it before the server has it

The `view` of a page or a part asks `sending` whether a command is on its way, and `coming` for the inputs of those that are. Both hold until the queries show what the command did, and a refusal takes it back, so you never change a list by hand:

```ts
view: (h, { coming, entries, sending }) =>
	h.ul.children(
		...entries.filter(({ id }) => !sending(api.shopping.remove, { id })).map(row),
		...coming(api.shopping.add, entries).map(({ name }) => h.li(name)),
	),
```

`entries` as the second argument leaves out what is in the list already, where the page makes the ids. A form of [`form`](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme) that is being saved counts as well.

### Tell what somebody else did

`tell` puts a notice there that no command of this person caused, and takes it back with `null`. There is one notice for each first word:

```ts
import { tell } from "@shivaedev/client/ui/tell.ts";

starts: ({ invitation }) =>
	tell("invitation", invitation && { action: { href: "/lists", label: "Show" }, message: `${invitation.from} shares a list.` }),
```

## Work in somebody else's data

A coach opens a client's diary. A module whose [`subject`](https://github.com/ShivaeDev/platform/tree/main/packages/identity/docs/acting-for-others.md) is a `delegatedSubject` has no operations until you say whose data you mean: `api.diary.mine` or `api.diary.of(person)`. A part takes the person as a prop, so one part serves both pages:

```ts
const Entries = part("Entries", {
	props: { person: Schema.String },
	queries: ({ person }) => ({ entries: api.diary.of(person).entries.query() }),
	view: (h, { entries, person }) =>
		entries.map(({ id, title }) => Button(h, `Remove ${title}`, { runs: send(api.diary.of(person).remove, { id }) }).key(`${id}`)),
});

// on her own page, and on a client's
Entries(h, { person: session.user.id });
Entries(h, { person: params.clientId });
```

It starts anew for another person. A form that writes for somebody is made with [`formFor`](https://github.com/ShivaeDev/platform/tree/main/packages/form#write-for-somebody-else).

## A page that is there before JavaScript

`prerendered: true` on a page with `who: "anybody"` is for what everybody may read, such as "about us". The build writes it as finished HTML, so it shows at once and a search engine finds it. It stands outside the `shell`, has no parameter in its address and no `queries`, and `now` in a part of it says the hour of the build until the app has started; a part whose query is in `asResult` reads once the page is open. Its `title` and `description` are what a shared link shows. An [invitation](https://github.com/ShivaeDev/platform/tree/main/packages/build#the-preview-of-an-invitation) gets words of its own with `linkPreview`.

It stays open, with what somebody typed, when they sign in on it or [become a guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md), and the next visitor gets it empty. Every other page is made anew for the person. A form on a page that stayed keeps no draft over a reload.

Such a page may share its address with one for people who are signed in, such as `/`, and then they get that one. The pages are written when [`src/client/prerender.ts`](https://github.com/ShivaeDev/platform/tree/main/packages/build#prerendered-marketing-pages) exports them, as it does in a new app.

## Change how the app looks around the pages

Failures, loading and notices look like the rest of [`kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme), so an app that imports `@shivaedev/kit/kit.css` says nothing about them. What is different in yours you add:

- **Notices are yours in CSS.** `.kit-notices` is the corner: at the top of a phone, 4.5rem below the clock so that a header of one row stays free, at the edge while a dialog is open, and at the bottom of a computer. To move it, set both ends of `inset-block`, because a place for only one stretches it. One notice is `.kit-notices > .kit-notice`, because `.kit-notice` alone is also every `Notice` on a page. Its `data-type` is `"success"` for a command that worked, `"failure"`, `"newVersion"`, which is the one with Reload, or `"news"` for everything else. `--kit-notice-stays` is the time until it goes. It is missing on a notice that stays, and while a mouse, a finger or the keyboard is in the corner, because the time starts again afterwards. So a bar that runs down from it is `scale: 0 1` by itself and `1 1` where its animation begins.

  ```css
  /* Below a header of two rows. */
  @media (width < 40rem) {
  	.kit-notices {
  		inset-block: calc(var(--safe-top, 0px) + 7rem) auto;
  	}
  }
  /* Filled. Its buttons take their colors from these too. */
  .kit-notices > .kit-notice[data-type="newVersion"] {
  	--card: var(--primary);
  	--card-foreground: var(--primary-foreground);
  	--foreground: var(--primary-foreground);
  	--muted: transparent;
  	--muted-foreground: var(--primary-foreground);
  }
  ```

- **`failure`** and **`loading`** of `sessionApp` draw what could not be read or crashed, and what is on its way. They are the same for every page and part: `loading: (h) => Loading(h, "One moment…")`.
- **`failureWords`** of `sessionApp` puts other words in place of platform's for a failure that is no refusal. Its `kind` is `"unexpected"` when the server failed, `"unavailable"` when it cannot do its work now, `"connection"` when nobody reached it, and `"unanswered"` when the connection broke and it may have worked; the type `UnexpectedWords` has all of them. `failureWords: ({ kind, message }) => (kind === "unexpected" ? "That is our fault. We are on it." : message)` changes one.
- **`shell`** stands around every page that somebody signed in opens, but not around a finished one. Copy [the starter's](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/client/Shell.ts). It names what it follows in `reads`, [`AtComputer`](#follow-the-time-and-the-window) to put the menu beside the page and `Opening` from `@shivaedev/client/ui/Opening.ts` to show a bar while the next page is on its way, and keeps the page in `h.div.key("page")`, or the page starts anew when the menu comes or goes. `atSuccess(() => Message.Worked())` from `@shivaedev/client/ui/atSuccess.ts` hears each command that says it worked, for [the light tap of a phone](https://github.com/ShivaeDev/platform/tree/main/packages/native#tap-and-vibrate).
- **`Theme`** from `@shivaedev/client/ui/Theme.ts` is what a person chose: `"light"`, `"dark"` or `"system"`. A component reads it with `reads: { theme: Theme }` and changes it with `$.run(Theme.set("dark"))`. It needs [a line in `index.html`](https://github.com/ShivaeDev/platform/tree/main/packages/build#light-and-dark).

You write nothing for a lost connection, for a new version while the page is open, and for where the focus goes when a pressed button disappears. A page that crashes says so in its place and the host hears of it. Only a component of your own leaves its place empty, so give one that may fail a `fallback` where you draw it, or put a `part` around it.
