# Routes of your own

[`httpRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/server#add-a-route-of-your-own) takes the method, the address and the handler of Effect's `HttpRouter.add`, and before the handler who may call it.

| Who                                                                                                                               | Who gets in                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `"signedIn"`                                                                                                                      | Everybody with an account. The handler finds the caller in `SessionUser`.                                                  |
| `ReadOrders`, a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) | People who have it, also those who may read only their own orders. `ReadOrders.any` lets in only who may read everybody's. |
| `"anybody"`                                                                                                                       | The whole internet. For a link in a mail or a call from another service, the handler checks the code itself.               |

Return several from `web` with `Layer.mergeAll`. Start the address with `/api/`, because `pnpm dev` answers most others with your page. **A `GET` only reads,** because a link on another site can open it as the person who clicks.

- **Refuse** with an error from `@shivaedev/errors/taxonomy.ts`: `new NotFound({ message: "No such order" })` answers 404, and the caller reads the message.
- **Read a body** with [`readBoundedBody`](https://github.com/ShivaeDev/platform/tree/main/packages/http#read-a-request-body), which also says how to allow a larger one.
- **Services:** the handler can use those of your modules. Give it another one with `.pipe(HttpRouter.provideRequest(OrdersLive))`. `Layer.provide` doesn't reach a handler. What a stream needs while it is sent belongs to the stream, with `Stream.provide(OrdersLive)`.
- **No cache keeps an answer** unless you set `cache-control`, and HTML or SVG runs no scripts, because an upload could bring some. A page of your own sets the header `content-security-policy`, such as `script-src 'self' 'unsafe-inline'`.
- **A route that visitors open too** is for `"anybody"`, and asks `resolveSession(headers, "GET /api/me")` from `@shivaedev/identity/server/session.ts` who is there. It answers an `Option` of `{ user }`.
- **A page of another site** can read the answer of a route for `"anybody"` when the handler ends in `.pipe(HttpMiddleware.cors())`. It sends JSON as `text/plain`, because the host refuses the question that a browser asks before `application/json`.

Link to a download with `<a href="/api/orders.csv" download>`. Without `download`, somebody whose session has ended leaves your app for a page of JSON. An installed app signs in without a cookie, so there fetch the file with `hostFetch` from `@shivaedev/contract/adapters/hostFetch.ts`.

For the signed calls of a service such as Stripe or GitHub, use [`webhookRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme). A library that brings a Fetch handler becomes a handler with [`fetchRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/http#serve-a-librarys-fetch-handler), and an agent with [`agentRoute`](https://github.com/ShivaeDev/platform/tree/main/packages/http#answer-with-an-agent).
