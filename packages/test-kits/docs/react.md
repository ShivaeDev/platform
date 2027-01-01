# Open a React app in a story

For an app that still draws with React. New apps draw with Effect UI and take [the other `openedApp`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#open-the-whole-app).

`openedApp` from `@shivaedev/test-kits/react/adapters/openedApp.ts` opens your app at an address, as the browser of one visitor of the [started host](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app):

```ts
import { openedApp } from "@shivaedev/test-kits/react/adapters/openedApp.ts";

const alice = yield* host.signedIn("alice");
const page = yield* openedApp({ App, host, modules: appModules, route: "/notes", visitor: alice });
const screen = page.driver(story.tell);
yield* screen.settle();
```

`App` is the component that your entry renders. It gets `app`, `auth` and `history`, and hands them to `SessionApp`.

- `page.driver`, `page.visits`, `page.history` and `clock` do the same as there.
- `page.holds("notes.add")` holds the reply to a call, as [`heldReplies`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md#hold-the-reply-to-a-named-call) does.
- `page.view` is the [rendered page](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/react.md#render-a-single-component). Options of a React root, such as `onCaughtError`, go beside `App`.

## Open it on a phone

[`installedPhone`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/phones.md) also needs the app's client, so that its waits know when the page is done. `start` gets the watched client and gives back React's root:

```ts
client: () => connectionActivity(clientApp(modules)),
start: (client) => startPhone(client),
```

`connectionActivity` is from `@shivaedev/test-kits/contract/adapters/connectionActivity.ts`. It follows the client that the app makes for each session. For a driver of your own it gives the `app`, `activity` and `sync`, and its second argument is the `activity` of `heldReplies`, when the client goes through one.
