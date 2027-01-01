# Contract clients

For someone whose story has a client of a contract: the whole app in a browser, a screen without its host, or a reply that is slow.

## Open the whole app

`openedApp` from `@shivaedev/test-kits/ui/openedApp.ts` opens the app that your `src/client/app.ts` makes with `sessionApp`, as the browser of one visitor of the [started host](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app):

```ts
import { openedApp } from "@shivaedev/test-kits/ui/openedApp.ts";
import { app } from "#client/app.ts";

const alice = yield* host.signedIn("alice");
const page = yield* openedApp({ app, host, route: "/notes", visitor: alice });
const screen = page.driver(story.tell);
yield* screen.settle();
```

Everything the page asks goes through the visitor, so signing in on the page signs the visitor in.

- `page.driver(tell)` is a [screen driver](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md) that knows when the app is done.
- `page.visits("/notes/7")` goes to another address of the app, and `page.history` holds where it is.
- `page.holds("notes.add")` holds the reply to a call, [as described below](#hold-the-reply-to-a-named-call).
- `page.announced()` is what a screen reader was told last about the page that opened.
- **The page's timers follow the story's clock, which stands still.** A story lets time pass itself, such as `TestClock.adjust("1 second")` before a retry, or [passes a `clock`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#wait-for-the-page) that moves while it waits. `host.timePasses("3 minutes")` moves [`now`](https://github.com/ShivaeDev/platform/tree/main/packages/client#follow-the-time-and-the-window) on a page that is open.

For an app that talks to no host, `mountedApp(app, "/notes")` from `@shivaedev/test-kits/ui/mountedApp.ts` only shows it, and you bring the client and the driver. An app that draws with React has [an `openedApp` of its own](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/react.md).

## Serve a contract without a socket

`layerLiveMemoryProtocol(group, handlers)` from `@shivaedev/test-kits/contract/liveMemoryProtocol.ts` connects client and server inside the story's process, as the host would. Take it for a screen whose real host would add nothing to the story.

- Pass the contract or a merge of contracts, never `Contract.application`, whose queries lack their live stream.
- **Build a repository that publishes its commits inside the handlers Layer.** Built outside, it has another `Reactivity`, and its commits never reach the live queries.

`watchHints(stream)` from `@shivaedev/test-kits/contract/testing.ts` listens to one `$changes` stream and keeps every delivery. For most stories it is better to look at the screen that should have changed.

## Hold the reply to a named call

`heldReplies(protocol)` from `@shivaedev/test-kits/contract/heldReplies.ts` wraps the protocol of a client that you make yourself. It shows what a person sees between the save on the host and the reply:

```ts
import { heldReplies } from "@shivaedev/test-kits/contract/heldReplies.ts";

const network = yield* heldReplies(layerLiveMemoryProtocol(contracts, handlers));
// Give network.protocol to the client, and network.activity(client) to the driver as its activity.

const reply = yield* network.holds("board.write");
// The person saves.
yield* reply.arrives;
// The host has saved it, and the screen does not know. Everything else passes.
yield* reply.delivers;
```

Name the call as the contract does. A query's name holds its result, and `"board.$changes"` holds the live updates of the contract. After `delivers` for updates, call `sync()`: they arrive one after the other. **With another `activity` than the network's, `settle()` waits for the held reply until it gives up.**

## What the device keeps

`memoryQueryStorage()` from `@shivaedev/test-kits/contract/memoryQueryStorage.ts` stands in for the browser's store of query results. Put its `layer` into the atom `deviceStorage` of `@shivaedev/client/deviceStorage.ts`, and read what is stored from `users`, by user and then by query key. A reload keeps what was stored when the new page gets the same instance.
