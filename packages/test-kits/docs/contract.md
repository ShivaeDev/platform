# Contract clients

For someone whose story has a client of a contract: a screen with live queries, or a raw stream of changes.

## Serve a contract without a socket

`layerLiveMemoryProtocol(group, handlers)` from `@shivaedev/test-kits/contract/liveMemoryProtocol.ts` connects client and server inside the story's process. It serves the contract as the application host does, so queries stay live, and it refuses a contract that the host would refuse to start. Take it for a screen whose real host would add nothing to the story.

- Pass the contract or a merge of contracts, never `Contract.application`, whose queries lack their live stream.
- Build a repository that publishes its commits inside the handlers Layer. It then shares the host's `Reactivity`, and its commits reach the live queries.
- For a transport of your own, `yield* liveHost(group, handlers, { protocol })` gives the group and handlers as the host serves them. Pass `"websocket"` for a socket: over `"http"` the host refuses live queries with `WebSocketRequired`. To let live queries follow a `Reactivity` that the story already has, pass a `channel` built on it: `LiveServer.layer.pipe(Layer.provideMerge(Layer.succeed(Reactivity.Reactivity, reactivity)))`.

`layerMemoryProtocol(group)` from `@shivaedev/test-kits/contract/testing.ts` is the plain RPC connection beneath it. You provide the group's handlers and middleware yourself. When the host lists `config.sensitiveKeys`, pass the same `sensitiveKeys` to it.

## Open the whole app

`openedApp` from `@shivaedev/test-kits/react/adapters/openedApp.ts` opens your app at an address, as the browser of one visitor of the [started host](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app):

```ts
import { openedApp } from "@shivaedev/test-kits/react/adapters/openedApp.ts";

const alice = yield* host.signedIn("alice");
const page = yield* openedApp({ App, host, modules: appModules, route: "/notes", visitor: alice });
const screen = page.driver(story.tell);
yield* screen.settle();
```

`App` is the component that your entry renders. It gets `app`, `auth` and `history`, and hands them to `SessionApp`. Everything the page asks goes through the visitor, so it has the visitor's cookies, and signing in on the page signs the visitor in.

- `page.driver(tell)` is a [screen driver](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md) that knows when the app is done. `settle()` waits for its requests, its commands and the live queries that show them, and `sync()` for a write that somebody else made.
- `page.visits("/notes/7")` goes to another address of the app, and `page.history` holds where it is.
- `page.holds("notes.add")` holds the reply to a call, as described below.
- `page.view` is the [rendered page](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#set-up-a-page-kit). Options of a React root, such as `onCaughtError`, go beside `App`.

The page's timers follow the story's clock, which stands still. A story lets time pass itself, such as `TestClock.adjust("1 second")` after typing into a search box or before a retry. For a page that is all about timers, pass `clock: yield* watchedClock` to `openedApp`, and each wait [moves the clock to the next timer](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#wait-for-the-page). Leave it out where a story uses an undo or another offer that runs out.

An app that starts in another way, such as on a [phone](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md), takes `connectionActivity(clientApp(modules))` from `@shivaedev/test-kits/contract/adapters/connectionActivity.ts`. It follows the client that the app makes for each session, and gives the `app`, `activity` and `sync` for a driver of your own.

### On Effect UI

`openedApp` from `@shivaedev/test-kits/ui/openedApp.ts` opens the app that your `src/client/app.ts` makes with `sessionApp`, unchanged:

```ts
import { openedApp } from "@shivaedev/test-kits/ui/openedApp.ts";
import { app } from "#client/app.ts";

const page = yield* openedApp({ app, host, route: "/notes", visitor: alice });
const screen = page.driver(story.tell);
```

`page.driver`, `page.visits`, `page.holds`, `page.history`, `page.view` and `clock` are the same as above. `page.announced()` is what a screen reader was told last about the page that opened.

For an app that talks to no host, `mountedApp(app, "/notes")` from `@shivaedev/test-kits/ui/mountedApp.ts` only shows it, and you bring the client and the driver.

## Hold the reply to a named call

`heldReplies(protocol)` from `@shivaedev/test-kits/contract/heldReplies.ts` wraps the protocol of a client. It shows what a person sees between the save on the host and the reply: a button that stays busy, a draft that waits, a screen without the news.

```ts
import { heldReplies } from "@shivaedev/test-kits/contract/heldReplies.ts";

const network = yield* heldReplies(layerLiveMemoryProtocol(contracts, handlers));
const watched = yield* connectionActivity(clientApp(modules, { protocol: network.protocol }), network.activity);

const reply = yield* network.holds("board.write");
// The person saves.
yield* reply.arrives;
// The host has saved it, and the screen does not know. Everything else passes.
yield* reply.delivers;
```

- Name the call as the contract does. A query's name holds its result, and `"board.$changes"` holds the live updates of the contract. After `delivers` for updates, call `sync()`: they arrive one after the other.
- Pass `network.activity` as shown, or as the driver's `activity` for one client: `network.activity(client)`. `settle()` then waits for all work except the held reply.
- Over a real socket, give it `socketProtocol({ url, headers, bearerToken, identity, webSocketConstructor })` from `@shivaedev/contract/socketProtocol.ts`.

## Watch the changes themselves

`watchHints(stream)` from `@shivaedev/test-kits/contract/testing.ts` listens to one `$changes` stream, waits for its first result and keeps every delivery.

## What the device keeps

`memoryQueryStorage()` from `@shivaedev/test-kits/contract/memoryQueryStorage.ts` stands in for the browser's store of query results. Put its `layer` into the atom `deviceStorage` of `@shivaedev/client/deviceStorage.ts`, with `useAtomInitialValues` around the app, and read what is stored from `users`, by user and then by query key. A reload keeps what was stored when the new page gets the same instance.
