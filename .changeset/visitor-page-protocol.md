---
"@shivaedev/test-story": minor
---

### Added

- `httpVisitor` exposes `protocol`, the page's RPC protocol Layer over WebSocket through the visitor's edge, carrying the cookies it holds, its public Host and its Origin. Give it to `makeClient` or `clientApp` as `protocol`, or to `browserReads`, so a screen kit hands its client the visitor's session instead of a `cookie` header.

### Fixed

- A visitor's RPC socket, from `rpc(group)` or `protocol`, keeps its pings and their timeout on live time, so a story that advances its clock with a page open no longer drops the socket with `SocketReadError: ping timeout`.

### Breaking

- `browserReads` takes the page's `protocol` Layer in place of `url`, `headers` and `webSocketConstructor`. Open an `httpVisitor` on the app, seed its cookies with `visitor.seedCookies(account.cookies)` and pass `protocol: visitor.protocol`; a kit that instruments its own sockets passes its own `RpcClient.layerProtocolSocket` Layer.
