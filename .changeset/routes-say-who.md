---
"@shivaedev/identity": minor
"@shivaedev/quality": minor
"@shivaedev/server": patch
"@shivaedev/photos": patch
---

### Added

- `@shivaedev/identity`: `httpRoute(method, path, who, handler)` from `@shivaedev/identity/server/httpRoute.ts` adds a route of your own that says who may call it: `"signedIn"`, a permission or `"anybody"`. A handler that reads `SessionUser` compiles only where the caller is known. It answers the shared errors, keeps every param of the address out of the log, lets no cache keep the answer and lets HTML run no scripts, unless the route sets those headers itself.

  ```ts
  httpRoute("GET", "/api/orders.csv", "signedIn", ordersAsCsv);
  ```

### Quality rules

- `@shivaedev/quality`: `boundaries/open-routes` reports `HttpRouter.add`, `HttpRouter.addAll` and `HttpRouter.use` in an application, because such a route says nowhere who may call it. Write it with `httpRoute`, and remove `redactedParams`, the session lookup and the answers to shared errors that the route had for itself. The signed calls of a service take `webhookRoute`.

### Fixed

- `@shivaedev/server`: A download from a route that breaks off half way is logged as `Route defect`. Until now nothing told of it, because the answer had already begun. Lines that a route logs, also while it sends a download, carry the route, the `requestId` and the caller. A `requestId` that your own middleware gave a request stays.
- `@shivaedev/server`: A word in the address of a route, such as `/join/quietriver`, no longer stands in the trace when the request fails. Only words with a digit or a capital were hidden there.
- `@shivaedev/server`: A value that no longer fits its Schema is logged when a route answers it with 400, as an error for somebody who is signed in and as a warning for a stranger.
- `@shivaedev/server`: The log line `HTTP request` names the route itself, where a route such as `/api/playerMessages` stood as `/api/:id`.
- `@shivaedev/photos`: Adding a photo while the database is away for a moment answers 503 instead of 500.
