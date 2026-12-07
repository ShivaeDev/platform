---
"@shivaedev/discord": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/discord`: `DiscordGateway.layer` requires `DiscordRest`, because the gateway reads Discord's session start limit before it identifies. Provide the REST Layer to the gateway: `DiscordGateway.layer.pipe(Layer.provideMerge(layer))`.

### Added

- `@shivaedev/discord`: before each fresh identify the gateway reads `session_start_limit` from `GET /gateway/bot` and waits for its reset when no starts remain; a failed read logs a warning and identifies anyway.
- `@shivaedev/test-kits`: the fake Discord answers `GET /gateway/bot`, records the close codes the client sends as `gateway.closeCodes` and, like Discord, ends the session on a client close with 1000 or 1001, and `gateway.unreachable(count)` refuses the next connections.

### Changed

- `@shivaedev/discord`: reconnects wait on an exponential, jittered backoff from one second, capped at one minute and reset after `READY` or `RESUMED`, and log the close code. A malformed gateway envelope reconnects and resumes instead of failing with `DiscordGatewayProtocolError`, which now marks only an unusable `HELLO` or `READY`.

### Fixed

- `@shivaedev/discord`: the gateway closes with code 4000 before a resume, so Discord keeps the session, and with 1000 before a fresh identify.
