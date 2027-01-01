# Screens

For someone whose story happens on a page. The kit draws the real page into a happy-dom document and connects it to the real server, and the story clicks and reads as a person does. `uiScreenVerbs` hands every verb below to the story. A kit of your own gets the same driver from [`openedApp`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#open-the-whole-app).

## Name what is on the page

Use the words that a person or a screen reader has for it:

- `{ label: "Email" }` is a form field: an input, a textarea, a select, a checkbox or a radio button.
- `{ name: "Save", role: "button" }` is everything else.
- A CSS selector is the way out for a thing without a name.

A string must match exactly; a regular expression can match a part. `within(target)` and `dialog({ name: "Preferences", role: "dialog" })` give the same driver for one part of the page, such as one of two regions that both have a Save button.

## Act

Each verb does one thing and does not wait for the result, so a story can also look at the page while it still saves:

```ts
yield* screen.enter({ label: "Title" }, "Buy milk");
yield* screen.click({ name: "Save", role: "button" });
yield* screen.settle();

expect(screen.text({ name: "Notes", role: "list" })).toBe("Buy milk");
```

- `click({ label: "Read" })` ticks a checkbox, and `select({ label: "Destination" }, "Paris")` takes the words that the option shows.
- **`pressKey` sends only the key events.** It types no text and does not do what a browser does by itself, such as moving on Tab.
- The window is as large as a phone's. `yield* screen.atComputer()` makes it a computer's until the story ends, for every page that the story has open.
- `phoneTheme("dark")` from `@shivaedev/test-story/client/phoneTheme.ts` turns the phone dark until the story ends.

## Read

`text`, `value`, `fieldError`, `selection`, `table` and `accessible` return their value at once, so they take no `yield*`. To read one late in a row of `outcomes`, write it as a function: `() => screen.text()`.

- `text(target)` leaves out what is hidden and puts blocks on their own lines, which `textContent` does not.
- `table(name)` returns the rows with their cells' texts, the header row first. It fails when there is no table, and many pages show none for an empty list.

## Wait for the page

`settle()` is for the person's own action, and `sync()` for a change from elsewhere, such as another person's save or a finished job. `find(target)` and `findText(text)` wait for something that appears later, `gone(target)` for something that disappears, and `navigatedAway("/sign-in")` for a redirect that leaves the page.

**A page with a debounce** needs time to pass before it shows what was searched, and a story's clock stands still. Acquire `yield* watchedClock` from `@shivaedev/test-story/server/watchedClock.ts` in `create` and pass it as `clock` to `openedApp`. Then wait with `findText` for what the page will show: until it is there, the wait moves the clock to the next timer. Leave it out where a story uses an undo or another offer that runs out, because the wait would let it expire, and where the page shows `now` or `everySecond`, because the wait would keep moving the time.

## A second device or person

One story can have several pages open at once, each with a driver of its own. In a kit whose `create` returns `laptop`, as the starter's notes kit does, this verb opens a second one:

```ts
import { openApp } from "#test-support/appScreen.ts";

opensAppOnHerPhone: Effect.fn("NotesScreen.opensAppOnHerPhone")(function* () {
	const phone = yield* openApp({ host: laptop.host, route: "/notes", visitor: laptop.visitor });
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

Another person gets `visitor: yield* laptop.host.signedIn("bob")`. Every driver finds all dialogs and notices in the document, so open one dialog at a time.

## A driver of your own

A page that `openedApp` cannot open, such as one without your app's client, gets a `screenDriver` from `@shivaedev/test-story/server/screenDriver.ts`. **`settle()` can only wait for what the driver knows,** and returns too early when a signal is missing. Give it all that your page has:

- `activity` for a contract client: `activityScreenSignal(clientActivity(client))` from `@shivaedev/contract/clientActivity.ts`.
- `transport` for requests outside the contract: the `pending` stream of [`domFetch`](#requests-from-the-page).
- `pending` for work of the page's own: a `Stream<boolean>` that starts with the current state, such as `AtomRegistry.toStream(registry, pendingAtom)`.

Page tests need the document: a file named `*.dom.spec.ts` has it in an app on `appTestConfig` from `@shivaedev/build/adapters/appTestConfig.ts`. Elsewhere, set Vitest's `test.environment` to `fileURLToPath(import.meta.resolve("@shivaedev/test-story/server/adapters/domEnvironment.config.ts"))`. The document is shared, so the stories of one file run one after the other.

## Requests from the page

`openedApp` sends them as its visitor. In a kit without it, `yield* domFetch(url)` from `@shivaedev/test-story/server/domFetch.ts` puts the page at the host's address until the story ends, and its requests go there with the document's cookies. Acquire it before the page is drawn. It returns the `fetch` for a client that takes one, as in `makeAuth({ fetch })`.

To start signed in, put a session's cookies into the document afterwards, with `seedCookies` from `@shivaedev/test-story/server/adapters/seedCookies.ts`:

```ts
const { cookies } = yield* mintUser(AppAuth, { origin: url }, "alice");
yield* seedCookies(cookies);
```

**Use `http://localhost:<port>` for the address,** because happy-dom sends secure cookies to `localhost` and not to `127.0.0.1`. [`mintUser`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/sign-in.md#start-signed-in) comes from test-kits.

When such a page signs in through GitHub or Google, it only sets its location. `yield* domNavigate()` from `@shivaedev/test-story/server/adapters/domNavigate.ts` then loads that address, follows the redirects and keeps the cookies.
