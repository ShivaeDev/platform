---
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: The HTTP visitor has `seedCookies(cookies)`, which puts cookies a kit minted, such as the `cookies` from `@shivaedev/test-kits`' `mintUser`, `signedInUser` or `signInAgain`, into the visitor's jar, so its next request sends a minted session like one the app set at sign-in.
- `@shivaedev/test-story`: The HTTP visitor has `follow(upstream)`, which points its edge at a host's new address after the host restarts on another port. The visitor keeps its public URL and its cookies.
- `@shivaedev/test-kits`: The jobs testing controller's `runUntilIdle(queues)` runs the workers until only the named queues are idle and returns only their failures, so a story can work some queues while a job in another queue stays held. `runUntilIdle()` still waits for every registered queue.

### Changed

- `@shivaedev/test-story`: The HTTP visitor presents its public host as `Host`, and its public origin as `Origin` on every request except `GET` and `HEAD`, so its requests pass the app's own same-origin check served locally and deployed behind a proxy.

### Breaking

- `@shivaedev/test-story`: The HTTP visitor's `rpc(group)` now speaks Effect RPC over a WebSocket at the host's `/rpc`, opened with the visitor's cookies, public host and `Origin`, like the app's own client for live changes. The host must serve RPC with the WebSocket protocol, and the socket keeps the cookies it was opened with, so a `Set-Cookie` on an RPC answer no longer reaches the jar; open a new client after signing in again. Kits that built a WebSocket client with a hand-made cookie header use `visitor.rpc(group)` instead.
