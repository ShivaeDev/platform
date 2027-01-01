# HTTP

For someone whose story has an outside service, a visitor who talks to the app over HTTP, or a connection that breaks. The app under test keeps its real server and its real HTTP client. Only the outside world is a fake.

## Play an outside service

`fakeHttpService` stands in for one outside API. Give each endpoint a name:

```ts
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

const api = yield* fakeHttpService({
	guard: ({ headers }) => headers.authorization === "Bearer story-key",
	routes: {
		comment: { method: "POST", path: "/pulls/:number/comments", reply: () => ({ body: { stored: true }, status: 201 }) },
		pull: { path: "/pulls/:number", reply: ({ params }) => ({ body: { number: params.number, title: "Draft" } }) },
	},
});
```

In `verbs`, `narrate` tells every request in the story. Traits and verbs script the rest by the route's name:

```ts
api.narrate(story.tell);
return {
	commentFailsOnce: () => api.scriptFault("comment", { kind: "status", reply: { status: 502 } }),
	holdPull: () => api.hold("pull"),
};
```

| You want                 | Write                                                                                                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| The next request to fail | `scriptFault(route, { kind: "status", reply })`. `{ kind: "drop" }` loses the connection before any headers and `{ kind: "reset" }` after them. |
| Every request to fail    | `const outage = yield* scriptFault(route, fault, { repeat: true })`, until `yield* outage.lift`.                                                |
| A request that waits     | `const held = yield* hold(route)`. `held.waiting` completes when a request has arrived, and `held.release` answers all that wait.               |
| Headers without a body   | `const stalled = yield* stall(route)`, with the same two controls.                                                                              |
| Only one resource        | `{ params: { number: "7" } }` as an option of these three.                                                                                      |
| What the app sent        | `api.requests`, refused ones too.                                                                                                               |
| A path of any length     | `:name*` as the last segment.                                                                                                                   |
| Bytes, or a slow body    | A `Uint8Array` as `body`, which is otherwise sent as JSON, or `chunks`.                                                                         |

### Wait for a request

`api.received` and `api.completed` are streams of the requests, for [`until`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md#wait-for-a-signal). To fix the order of two requests, hold the second, wait until the first is completed, then release. `untilAbandoned(matches, { name })` waits until the app gives up on a request, as after a timeout.

## Send outside requests to the fake

No story's `fetch` leaves the machine. Route the hostname to the fake in `create`, so that the app keeps its real addresses:

```ts
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

yield* routeOutbound({ "api.github.com": api.url, "github.com": api.url });
```

## Visit the app

`httpVisitor` is one person with their own cookies who talks to the real server. In a story of a whole app, [`host.visitor()` and `host.signedIn("ada")`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) return one:

```ts
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";

const ada = yield* httpVisitor(host.baseUrl);
const response = yield* ada.request("/session");
```

It keeps the cookies that the app sets and sends the app's own `Origin`, as a browser at that address does. It returns a redirect instead of following it, so the story can take the next step itself. It checks no CORS or SameSite rules.

- **The app's own client.** Pass `ada.protocol` to `makeClient` as `protocol`, and the client has the visitor's session.
- **A restart.** `ada.follow(newBaseUrl)` moves the visitor to a host that started again, still signed in.
- **A public address.** `baseUrl: "https://app.example"` is the address the visitor sees, as behind a proxy that ends TLS. Secure cookies need it.

Wrap requests and their answers in the kit's words, so that a readout says `"signed in as ada"` and the spec never looks at a status or a header.

## Put a proxy in front of the app

`forwardingProxy(upstream, options?)` from `@shivaedev/test-story/server/forwardingProxy.ts` stands between the caller and the app, for a story about client addresses or a lost connection. Send the requests to `proxy.url`. `proxy.disconnect` cuts all connections and refuses new ones, `proxy.hold` leaves them open without an answer, and `proxy.online` ends both. The addresses in `forwardedHops` stand in `x-forwarded-for` in place of the caller's own.
