# Screens

For someone whose story happens on a page. The kit renders the real page into a happy-dom document and connects it to the real server, and the story clicks and reads as a person does. The starter's kits hand every verb below to the story; in another app, [set up a page kit](#set-up-a-page-kit) first.

## Name what is on the page

Use the words that a person or a screen reader has for it:

- `{ label: "Email" }` is a form field: an input, a textarea or a select.
- `{ name: "Save", role: "button" }` is everything else.
- A CSS selector is the way out for a thing without a name.

Strings must match exactly; a regular expression can match a part. Each target must match exactly one visible element. When none or several match, the story fails and lists what is on the page.

`within(target)` gives the same driver for one part of the page, such as one of two regions that both have a Save button. `dialog({ name: "Preferences", role: "dialog" })` does so for an open dialog. The driver also finds open dialogs and notices outside your `root`; notices are in a live region at the end of `body`, where `NoticeHost` puts them.

## Act

`click`, `enter`, `select`, `submit`, `focus`, `blur`, `hover` and `pressKey` each do one thing. A disabled control refuses, as it does for a person. `select` takes the words that the option shows, as in `screen.select({ label: "Destination" }, "Paris")`. None of them waits for the result, so a story can look at the page while it still saves:

```ts
yield* screen.enter({ label: "Title" }, "Buy milk");
yield* screen.click({ name: "Save", role: "button" });
yield* screen.settle();

expect(screen.text({ name: "Notes", role: "list" })).toBe("Buy milk");
```

A checkbox and a radio button are fields too: `screen.click({ label: "Read" })` ticks one. `focus`, `blur`, `hover` and `pressKey` take anything on the page, such as the slider that a [chart](../../chart/README.md) is.

`pressKey` sends only the key events. It types no text and does not do what a browser does by itself, such as moving on Tab.

Every story starts in a window as large as a phone's, 390 by 844. `yield* screen.atComputer()` makes it 1440 by 900 until the story ends, so a page that asks for the width or uses [`useComputer`](https://github.com/ShivaeDev/platform/tree/main/packages/react#at-a-computer) shows its other shape. All pages of a story share the window.

`phoneTheme("dark")` from `@shivaedev/test-story/client/phoneTheme.ts` turns the phone dark until the story ends, and the page's `prefers-color-scheme` queries hear of it.

## Read

| Readout               | What it returns                                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `text(target?)`       | The visible text of the target, or of the whole page. Blocks are on their own lines.                                                   |
| `labelledText(label)` | The text of the one element with that label.                                                                                           |
| `value(field)`        | What stands in a field.                                                                                                                |
| `fieldError(field)`   | The error that belongs to a field, or `""`.                                                                                            |
| `selection(field)`    | The chosen value and the options of a select.                                                                                          |
| `table(name)`         | The visible rows of a table with their cells' texts, the header row first. It fails when there is no table, as for many an empty list. |
| `accessible(target)`  | The name and role that a screen reader gets.                                                                                           |

They return their value at once, so they take no `yield*`. To read one late in a row of `outcomes`, write it as a function: `() => screen.text()`.

## Wait for the page

A story starts while the page still loads, so its first line is often `yield* settle()`.

| Wait                    | Use it                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `settle()`              | After the person's own action. It waits until the page has the answers and shows them.                                                                             |
| `sync()`                | After a change from elsewhere, such as another person's save or a finished job. It also returns when nothing changed, so use it before you claim that nothing did. |
| `find(target)`          | For something that appears later; it returns the element. `findText(text)` finds it by its text.                                                                   |
| `gone(target)`          | For something that disappears.                                                                                                                                     |
| `navigatedAway(prefix)` | After a redirect that leaves the page, such as `/sign-in`.                                                                                                         |

`settle()` can only wait for what it knows. Give the driver at least one signal, and all that your page has:

- `activity` for a contract client. It covers its commands, first results and retries. A live query that another person's change runs again does not keep `settle()` waiting; that is what `sync()` is for.
- `transport` for requests outside the contract: the `pending` stream of `domFetch` below.
- `pending` for work of the page's own: a `Stream<boolean>` that starts with the current state, such as `AtomRegistry.toStream(view.registry, pendingAtom)`. A plain function works when every end of the work changes the page.

`settle()` does not know that a page's code is still loading. After a click to a page behind `lazyRouteComponent`, wait for something on that page with `find`.

A wait ends after 10 seconds of real time. `find` and `findText` look for 3 seconds. They look for 10 when, after those 3, one of the driver's signals is busy, the page says that it is loading or a dialog is open. The wait's own option sets another limit. The driver's `timeoutMs` does so for every wait, but a `find` on a busy page still gets at least 10 seconds.

**A page with a debounce** needs time to pass before it shows what was searched. Acquire `yield* watchedClock` from `@shivaedev/test-story/server/watchedClock.ts` in `create` and pass it to the driver as `clock`. Then wait for what the page will show, with `findText` for example: until it is there, the wait moves the story's clock to the next timer.

## Start signed in

Most stories start with a session that a trait puts there. Mint one with test-kits. A client on an [`httpVisitor`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#visit-the-app) gets it with `visitor.seedCookies(cookies)`, and a page on `domFetch` with `seedCookies`:

```ts
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";

const { cookies } = yield* signedInUser(testAuth, { email: "alice@example.test", name: "Alice" });
yield* seedCookies(cookies);
```

Call `domFetch` first, so that both use the same address, and use `http://localhost:<port>` for it: happy-dom sends secure cookies to `localhost` but not to `127.0.0.1`.

A story about signing in goes the real way. For a provider such as GitHub, the page only sets its location; `yield* domNavigate()` from `@shivaedev/test-story/server/adapters/domNavigate.ts` then loads that address, follows the redirects and keeps the cookies.

## A second device or person

One story can have several pages open at once, each with a driver of its own. In a kit whose `create` returns `laptop`, as the starter's notes kit does, this verb opens a second one:

```ts
import { openApp } from "#test-support/appScreen.ts";

opensAppOnHerPhone: Effect.fn("NotesScreen.opensAppOnHerPhone")(function* () {
	const phone = yield* openApp({ host: laptop.host, route: "/", visitor: laptop.visitor });
	return uiScreenVerbs(phone, (line) => story.tell(`on her phone: ${line}`));
}),
```

```ts
notesScreen.it("a note alice adds on her laptop appears on her phone", [], function* ({ addsNote, opensAppOnHerPhone, settle }) {
	yield* settle();
	const phone = yield* opensAppOnHerPhone();
	yield* phone.settle();

	yield* addsNote("Buy milk");
	yield* phone.sync();

	expect(phone.table("Saved notes")).toStrictEqual([
		["Title", "Words"],
		["Buy milk", "Counting words…"],
	]);
});
```

- The second page has the driver's verbs, not the kit's own such as `addsNote`.
- Another person gets `visitor: yield* laptop.host.signedIn("bob")`.
- A failure shows the page that the kit's `inspect` returns, so usually the first one.
- Every driver finds all dialogs and notices in the document, so open one dialog at a time.

## Errors in the console

A page story fails when it logs a console error, a React warning included. Fix the warning.

When an error is the point of the story, declare it: `yield* expectCaughtError(matches)` from `@shivaedev/test-story/server/consoleErrorGuard.ts` returns the handler for the root's `onCaughtError`. The story then fails when that error does not come.

Two cases need a wrapper, or React warns:

- A step outside the driver that changes what React shows runs in `act(effect)` from `@shivaedev/test-story/client/adapters/react.ts`.
- A kit that also renders the server's HTML in the same process wraps that in `inServerRender(effect)` from `@shivaedev/test-story/server/domDocument.ts`.

## Wait for a page's live queries

`browserReads` from `@shivaedev/test-story/server/browserReads.ts` sits between a page's client and its server:

```ts
const observed = yield* browserReads({ contracts: [Notes], protocol: visitor.protocol });
const client = makeClient({ notes: Notes }, { protocol: observed.protocol });
```

`observed.subscriptions()` lists each live query and whether it was answered or refused. `yield* observed.waitForSubscriptions` waits until all have an answer.

## Set up a page kit

Install `happy-dom`, and for React also `react`, `react-dom`, `@effect/atom-react` and their types. An app that uses `appTestConfig` from `@shivaedev/build/adapters/appTestConfig.ts`, as the starter does, is ready: a file named `*.dom.spec.ts` runs with a page. In any other file, `window` is not defined. Elsewhere choose the environment for the page tests:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		environment: fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts")),
	},
});
```

A host in the same process keeps Node's own `fetch`, while the page has a window with cookies. Every story starts on a blank document without cookies, storage or requests from the story before. That window is shared, so the stories of one file run one after the other.

A page kit starts the host in `create`, opens the page and gives the driver to the spec. For a whole app, [`openedApp`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#open-the-whole-app) does all of that in one call, as the starter's [`appScreen.ts`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/test-support/appScreen.ts) shows. A single component renders with its own client:

```tsx
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { screenSync } from "@shivaedev/contract/screenSync.ts";
import { ConnectionProvider } from "@shivaedev/react/client/useConnectionStatus.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

const view = yield* render(
	<ConnectionProvider client={client}>
		<NotesPage />
	</ConnectionProvider>,
);

const screen = screenDriver({
	act: reactAct,
	activity: activityScreenSignal(clientActivity(client)),
	root: view.container,
	sync: screenSync(client, view.registry),
	tell: story.tell,
});
```

`render` attaches a React root with its own atom registry and unmounts it when the story ends. `view.render(node)` renders again into the same root, and `view.unmount` removes it in the middle of a story.

Make the client with `runtime: yield* storyRuntime` from `@shivaedev/test-story/client/storyRuntime.ts`, so its retries and timers follow the story's clock.

Then add the domain's own verbs beside the driver's, such as `addsNote`.

## Requests from the page

`yield* domFetch(url)` from `@shivaedev/test-story/server/domFetch.ts` puts the page at an address until the story ends. Acquire it before the render. The page's own requests, such as one for a photo by its path, then reach that host with the document's cookies.

It returns the same `fetch` for a client that takes one, as in `makeAuth({ fetch })`, and `fetch.pending` for the driver's `transport`.

The server and other people of a story share the global `fetch` with the page, so a request that brings a `cookie` header of its own goes out as it is. Anybody without one is an [`httpVisitor`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#visit-the-app). With several pages open, such requests carry the cookies of the page that was opened last.

## Go back

`domHistoryIndex()` from `@shivaedev/test-story/server/adapters/domHistoryIndex.ts` says how many entries the history has before this page, for a kit that plays a back button.
