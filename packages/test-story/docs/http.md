# HTTP

For someone whose story has an outside service, a visitor who talks to the app over HTTP, or a connection that breaks. The app under test keeps its real server and its real HTTP client. Only the outside world is a fake, and every helper here closes with the story that opened it.

## Play an outside service

`fakeHttpService` stands in for one outside API. Give each endpoint a name; it answers GET unless it names another `method`:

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

| You want                   | Write                                                               | What it does                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A reply                    | `reply: (request) => ({ status, headers, body, chunks })`           | All four are optional. `body` is sent as JSON, or as it is when it is a `Uint8Array`. `chunks` is sent piece by piece.                                                                 |
| Something from the request | `request.params`, `query`, `headers`, `method`, `path`, `body`      | `:name` in a path matches one segment, and a final `:name*` all that remain. `body` is a Buffer.                                                                                       |
| A credential               | `guard`, on the service or on one route                             | A request that fails it gets 401 and uses up no scripted failure. A path without a route gets 404.                                                                                     |
| A failure                  | `scriptFault(route, { kind: "status", reply })`                     | The next request gets this answer. `reply` may be a function of the request and the story clock's time in milliseconds.                                                                |
| A lost connection          | `scriptFault(route, { kind: "drop" })`                              | The next request loses its connection before any headers. `{ kind: "reset" }` loses it after them.                                                                                     |
| A failure that stays       | `const outage = yield* scriptFault(route, fault, { repeat: true })` | Every request fails until `yield* outage.lift`.                                                                                                                                        |
| A request that waits       | `const held = yield* hold(route)`                                   | `held.waiting` completes when a request has arrived, and `held.release` answers all that wait. `{ once: true }` holds only the first. A failure scripted as well comes at the release. |
| Headers without a body     | `const stalled = yield* stall(route)`                               | The same two controls, but the headers are sent before the wait.                                                                                                                       |
| Only one resource          | `{ params: { number: "7" } }` as an option of these three           | Requests with other parameters are answered as usual.                                                                                                                                  |
| What the app sent          | `api.requests`                                                      | Every request so far, refused ones too. Its `status` is a number, `"pending"`, or `"unanswered"` when the connection closed first.                                                     |

Headers and bodies stay out of what the story tells. A `reply` or `guard` that throws fails the story, so return an error status to play a broken service.

### Wait for a request

`api.received` and `api.completed` are streams of the requests, for [`until`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md#wait-for-a-signal). To fix the order of two requests, hold the second, wait until the first is completed, then release. `untilAbandoned(matches, { name })` waits until the app gives up on a request, as after a timeout.

## Send outside requests to the fake

When the app calls a fixed address, route that hostname to the fake in `create`:

```ts
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

yield* routeOutbound({ "api.github.com": api.url, "github.com": api.url });
```

The app's `fetch` then reaches the fake with its path, query, headers and body unchanged. From then on, a request to any other host outside this machine fails the story and names the host, even when the app catches the error. `{ passthrough: true }` as a second argument lets such requests out, but never from a page.

A kit whose fake runs outside the story can give the same map as its `outbound` option. A page never reaches a real outside host, with or without routing.

## Visit the app

`httpVisitor` is one person with their own cookies who talks to the real server:

```ts
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";

const ada = yield* httpVisitor(host.baseUrl);
const response = yield* ada.request("/session");
```

It keeps the cookies that the app sets and sends the app's own `Origin`, as a browser at that address does. It returns a redirect instead of following it, so the story can take the next step itself.

- **A session to start from.** `ada.seedCookies(cookies)` takes the cookies that `signedInUser` from [test-kits](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme) returns. `ada.cookies()` reads what the visitor holds now.
- **The app's own client.** `ada.protocol` is the visitor's socket to `/rpc`. Pass it to `makeClient` or `clientApp` as `protocol`, and the client has the visitor's session. `ada.rpc(Group)` gives a plain RPC client instead.
- **A restart.** `ada.follow(newBaseUrl)` moves the visitor to a host that started again, still signed in.
- **A public address.** `baseUrl: "https://app.example"` is the address the visitor sees, as behind a proxy that ends TLS. Secure cookies need it. `headers` sends other headers, such as a foreign `origin`, and `edge` takes the options of the proxy below.

It checks no CORS or SameSite rules; those belong to a browser.

Wrap requests and their answers in the kit's words. A readout says `"signed in as ada"`, and the spec never looks at a status or a header:

```ts
app.it("keeps ada's session separate from bob's", [visiting("ada"), visiting("bob")], function* ({ as }) {
	yield* as("ada").signsIn();

	yield* outcomes([
		["ada's session", () => as("ada").session(), "signed in as ada"],
		["bob's session", () => as("bob").session(), "signed out"],
	]);
});
```

## Put a proxy in front of the app

`forwardingProxy(upstream, options?)` from `@shivaedev/test-story/server/forwardingProxy.ts` stands between the caller and the app, for a story about client addresses or a lost connection. Send the requests to `proxy.url`.

- It adds the caller's address to `x-forwarded-for`, or the addresses in `forwardedHops`. `headers` replaces any header.
- `localAddress` chooses the address from which the app sees the connection, such as `"::1"`.
- `proxy.disconnect` cuts all connections and refuses new ones. `proxy.hold` leaves them open without an answer. `proxy.online` ends both.

## Break a live socket

`rpcSocketHost(group, handlers)` from `@shivaedev/test-story/server/rpcSocketHost.ts` serves an RPC group over WebSocket at `host.url`, for a story about how a client reconnects:

| Control                       | What it does                                                               |
| ----------------------------- | -------------------------------------------------------------------------- |
| `drop`                        | Closes every open socket, as a lost connection does.                       |
| `pause`                       | Stops reading from the open sockets, so they look open and answer nothing. |
| `hold`, then `held`           | Later handshakes wait; `held` completes when one has arrived.              |
| `refuse`                      | Later handshakes get 503.                                                  |
| `accept`                      | Ends `hold` and `refuse`.                                                  |
| `handshakes`, `nextHandshake` | How many handshakes came, and a wait for the next one.                     |

`hold` followed by `drop` keeps a client reconnecting until the story accepts it.
