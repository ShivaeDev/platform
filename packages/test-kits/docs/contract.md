# Contract clients

For someone whose story has a client of a contract: a screen with live queries, or a raw stream of changes.

## Serve a contract without a socket

`layerLiveMemoryProtocol(group, handlers)` from `@shivaedev/test-kits/contract/liveMemoryProtocol.ts` connects client and server inside the story's process. It serves the contract as the application host does, so queries stay live, and it refuses a contract that the host would refuse to start. Take it for a screen whose real host would add nothing to the story.

- Pass the contract or a merge of contracts, never `Contract.application`, whose queries lack their live stream.
- Build a repository that publishes its commits inside the handlers Layer. It then shares the host's `Reactivity`, and its commits reach the live queries.
- For a transport of your own, `yield* liveHost(group, handlers, { protocol })` gives the group and handlers as the host serves them. Pass `"websocket"` for a socket: over `"http"` the host refuses live queries with `WebSocketRequired`. To let live queries follow a `Reactivity` that the story already has, pass a `channel` built on it: `liveServerLayer.pipe(Layer.provideMerge(Layer.succeed(Reactivity.Reactivity, reactivity)))`.

`layerMemoryProtocol(group)` from `@shivaedev/test-kits/contract/testing.ts` is the plain RPC connection beneath it. You provide the group's handlers and middleware yourself. When the host lists `config.sensitiveKeys`, pass the same `sensitiveKeys` to it.

## Settle a screen of the whole app

An app that connects inside its session boundary makes its client only once somebody is signed in. `connectionActivity` follows that client, also through sign-in and sign-out, so that the screen driver knows when it is done:

```ts
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";

const watched = yield* connectionActivity(app);
yield* render(createElement(App, { app: watched.app }));
const driver = screenDriver({ act: reactAct, activity: watched.activity, root: () => document.body, sync: watched.sync, tell });
```

`settle()` then waits for the story's commands and for the live queries that show them, and `sync()` for a write that somebody else made. Stop the host before you close the database: a live query that is still reading when the screen closes reports nothing.

## Watch the changes themselves

`watchHints(stream)` from `@shivaedev/test-kits/contract/testing.ts` listens to one `$changes` stream, waits for its first result and keeps every delivery. [`settledQueries`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) counts the runs of a query that a screen has mounted.

## What the device keeps

`memoryQueryStorage()` from `@shivaedev/test-kits/contract/memoryQueryStorage.ts` stands in for the browser's store of query results. Pass its `layer` as `SessionBoundary`'s `persist`, and read what is stored from `users`, by user and then by query key. A reload keeps what was stored when the new page gets the same instance.
