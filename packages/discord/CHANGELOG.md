# Changelog

## 0.12.11 - 2027-01-02

### Changed

- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/http` from 0.30.0 to 0.30.1.

## 0.12.10 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.

## 0.12.9 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/http` from 0.29.0 to 0.29.1.

## 0.12.8 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.28.0 to 0.29.0.

## 0.12.7 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.27.1 to 0.28.0.

## 0.12.6 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/http` from 0.27.0 to 0.27.1.

## 0.12.5 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.3 to 0.27.0.

## 0.12.4 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/http` from 0.26.2 to 0.26.3.

## 0.12.3 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.12.2 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.
- Update `@shivaedev/http` from 0.26.0 to 0.26.1.

## 0.12.1 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.

## 0.12.0 - 2026-12-25

### Fixed

- `DiscordToken.layer` drops a space or a line break around the token, with which Discord refuses the bot.

### Breaking

- `gateway.run` takes the intents as its first argument: `gateway.run(intents, handler)`. `DiscordConfig` holds only `apiUrl`, so a Layer that set the intents goes, and a test gives `{ apiUrl: discord.server.url }`.
- The gateway opens its own socket. Remove `webSocketLayer`, which is gone. A test still provides `GatewayTransport`, now a `Context.Reference`.

## 0.11.6 - 2026-12-25

### Changed

- Update `@shivaedev/http` from 0.24.0 to 0.25.0.

## 0.11.5 - 2026-12-25

### Changed

- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/http` from 0.23.0 to 0.24.0.

## 0.11.4 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.

## 0.11.3 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.
- Update `@shivaedev/http` from 0.22.1 to 0.22.2.

## 0.11.2 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.

## 0.11.1 - 2026-12-23

### Changed

- Update `@shivaedev/service` from 0.10.2 to 0.11.0.

## 0.11.0 - 2026-12-23

### Fixed

- a Discord bot whose handler works longer than a heartbeat, about 40 seconds, keeps its connection and finishes the work. It used to be cut off, and the event was lost.

### Breaking

- `rest/layer.ts` is gone. Provide `DiscordRest.layer` from `@shivaedev/discord/rest/service.ts`, which needs the same services as `layer` did.
- `DiscordRestLimits` and the modules under `rest-limits/` are gone; the limits are part of `DiscordRest`. In traces, the spans `DiscordRestLimits.wait`, `.observe` and `.refuse` are now `DiscordRest.wait`, `DiscordRest.observe` and `DiscordRest.refuse`.

## 0.10.1 - 2026-12-23

### Changed

- Update `@shivaedev/errors` from 0.23.0 to 0.23.1.
- Update `@shivaedev/http` from 0.21.0 to 0.21.1.

## 0.10.0 - 2026-12-22

### Changed

- use Effect's own timeout in place of the helper removed from `@shivaedev/http`.

### Breaking

- `DiscordRest.request` takes no `options`, and the type `RequestOptions` is gone; every answer has the one 1 MiB limit. Remove the fourth argument, and ask Discord for a smaller page when an answer is larger.

## 0.9.8 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.19.0 to 0.20.0.

## 0.9.7 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.

## 0.9.6 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.9.5 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.

## 0.9.4 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/http` from 0.16.3 to 0.17.0.

## 0.9.3 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.

## 0.9.2 - 2026-12-09

### Changed

- gateway reconnects wait on `backoff` from one second up to one minute. The jitter now also applies at the cap, so a wait there lasts between 48 and 72 seconds instead of exactly one minute. REST retries keep their half-second start.

## 0.9.1 - 2026-12-08

### Changed

- Update `@shivaedev/http` from 0.16.0 to 0.16.1.

## 0.9.0 - 2026-12-08

### Breaking

- the `request` helper and its module `@shivaedev/discord/request.ts` are gone; `DiscordRest.request` is the one way to call Discord's REST API. Replace `request(method, path, Schema, body, options)` with `(yield* DiscordRest).request(method, path, body, options).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema)))`, importing `DiscordRest` from `@shivaedev/discord/rest/service.ts`. A call that decoded with `Schema.Unknown` drops the decode. Spans lose the outer `Discord.request` span; each call is traced as `DiscordRest.request`.

## 0.8.1 - 2026-12-08

### Changed

- Update `@shivaedev/service` from 0.9.3 to 0.10.0.

## 0.8.0 - 2026-12-08

### Breaking

- `DiscordToken.fromEnv` → `DiscordToken.layer()`, which reads `DISCORD_TOKEN` by default; another variable is `DiscordToken.layer(Config.Redacted("NAME"))`. Provide a fixed token with `DiscordToken.layer(Config.succeed(token))` instead of `Layer.succeed(DiscordToken)(token)`.

## 0.7.0 - 2026-12-07

### Added

- before each fresh identify the gateway reads `session_start_limit` from `GET /gateway/bot` and waits for its reset when no starts remain; a failed read logs a warning and identifies anyway.
- `DELETE`, `GET`, `HEAD`, `PATCH` and `PUT` calls that fail with a 5xx status or a transport failure retry up to three times on an exponential, jittered backoff. `POST` is not retried.
- `DiscordToken.fromEnv` reads the bot token from `DISCORD_TOKEN` through Effect Config as a redacted value. A missing or empty variable fails the Layer with `Config.ConfigError` before any request is sent.
- A Discord status failure carries the answer decoded as `DiscordErrorBody` (`code`, `message`, `errors`) in `errorBody`, read from a 16 KiB excerpt so the nested field errors fit.
- `DiscordTransportError` carries the HTTP client failure as `cause`, in Effect's serializable `HttpClientErrorSchema` form.
- `request` and `DiscordRest.request` take `options.maxBodyBytes`, replacing the 1 MiB response limit for one call.

### Changed

- reconnects wait on an exponential, jittered backoff from one second, capped at one minute and reset after `READY` or `RESUMED`, and log the close code. A malformed gateway envelope reconnects and resumes instead of failing with `DiscordGatewayProtocolError`, which now marks only an unusable `HELLO` or `READY`.
- `DiscordRest` runs one call at a time per route and major identifier instead of one per bot, so a slow call on one channel no longer holds up another.

### Fixed

- the gateway closes with code 4000 before a resume, so Discord keeps the session, and with 1000 before a fresh identify.
- Each interaction's callback has its own queue and rate-limit bucket, so an answer Discord holds no longer delays another interaction's answer, and a global rate limit no longer delays interaction callbacks, which Discord exempts from it.
- A webhook or interaction call that fails at the transport, or whose answer is cut off mid-body, no longer carries its token in `DiscordTransportError`. The failure's message, JSON and cause chain name the call by its tokenless URL (`/webhooks/42/:token`); `DiscordTransportError` now carries `method` and that `url`, and its `cause` keeps the failure's kind and underlying cause without the request.
- status failures and `RemoteRateLimited` no longer carry a webhook or interaction token in `url`, and calls on those paths send no HTTP client span with the token in its URL attributes.
- Rate-limit route keys no longer hold webhook or interaction tokens; a webhook's major is its id.

### Breaking

- `DiscordGateway.layer` requires `DiscordRest`, because the gateway reads Discord's session start limit before it identifies. Provide the REST Layer to the gateway: `DiscordGateway.layer.pipe(Layer.provideMerge(layer))`.

## 0.6.0 - 2026-12-07

### Added

- `request` opens a `Discord.request` span around `DiscordRest.request`, and each gateway socket session opens a `Discord.gatewayConnection` span under `DiscordGateway.run`.

### Breaking

- Discord REST calls that exhaust their rate-limit retries fail with `RemoteRateLimited` from `@shivaedev/http/errors.ts` instead of `DiscordRateLimited`, which is removed. The error carries the method, the request URL, status 429 and `retryAfter` as the UTC `DateTime` that Discord's final `retry_after` names, so one handler covers rate limits from Discord and every other HTTP integration. Replace `Effect.catchTag("DiscordRateLimited", …)` with `Effect.catchTag("RemoteRateLimited", …)`, and read the retry instant from the `DateTime` in `retryAfter` instead of a number of seconds.

## 0.5.6 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.11.0 to 0.12.0.

## 0.5.5 - 2026-12-07

### Fixed

- a REST call that Discord never answers, or whose body never arrives, fails with `DiscordTransportError` after ten seconds instead of holding the service's REST lock forever and blocking every later call. The rate-limit wait before each attempt does not count toward the ten seconds.

## 0.5.4 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.10.0 to 0.10.1.

## 0.5.3 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.9.4 to 0.10.0.

## 0.5.2 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.5.1 - 2026-11-21

### Changed

- Update `@shivaedev/http` from 0.9.2 to 0.9.3.

## 0.5.0 - 2026-11-21

### Breaking

- import from `@shivaedev/discord/gatewayConnection.ts` instead of `@shivaedev/discord/adapters/gatewayConnection.ts`, which moved out of `adapters/`.
- import from `@shivaedev/discord/restStatus.ts` instead of `@shivaedev/discord/adapters/restStatus.ts`, which moved out of `adapters/`.
- import from `@shivaedev/discord/routeKey.ts` instead of `@shivaedev/discord/adapters/routeKey.ts`, which moved out of `adapters/`.
- import from `@shivaedev/discord/webSocketLayer.ts` instead of `@shivaedev/discord/adapters/webSocketLayer.ts`, which moved out of `adapters/`.

## 0.4.7 - 2026-11-20

### Changed

- Update `@shivaedev/http` from 0.9.1 to 0.9.2.

## 0.4.6 - 2026-11-20

### Changed

- Update `@shivaedev/http` from 0.9.0 to 0.9.1.

## 0.4.5 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.4.4 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.4.3 - 2026-11-08

### Changed

- Update `@shivaedev/service` from 0.8.2 to 0.9.0.

## 0.4.2 - 2026-11-07

### Changed

- Update `@shivaedev/service` from 0.8.1 to 0.8.2.

## 0.4.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.4.0 - 2026-11-05

### Changed

- REST operations yield their declared dependencies; a dedicated rate-limit service owns pacing state for the registered Layer's lifetime. REST and gateway operations have named tracing spans.

### Breaking

- Import `DiscordRest` from `@shivaedev/discord/rest/service.ts` and provide `layer` from `@shivaedev/discord/rest/layer.ts` in place of `DiscordRest.layer`. The composed Layer supplies the rate-limit service; continue supplying the native HTTP client, bot token and optional config once at registration.
- Import `DiscordGateway` from `@shivaedev/discord/gateway/service.ts`. Its Layer and `run(handler)` signature stay the same.
- Replace direct uses of the removed `restClient.ts` and `rateLimits.ts` factories with the composed REST Layer and `DiscordRest.request`. Direct gateway integrations import `run` from `gateway/run.ts` and `gatewayConnection` from `adapters/gatewayConnection.ts` instead of `runGateway.ts` and `gatewayConnection.ts`.

## 0.3.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.2.2 - 2026-11-05

### Changed

- Update `@shivaedev/http` from 0.6.1 to 0.7.0.

## 0.2.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.2.0 - 2026-11-04

### Added

- Provides independent Effect bot REST and gateway services, typed failures, bucket and global rate-limit waits, and scoped reconnect/resume lifecycles.

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.1.0 - 2026-11-04

### Added

- Introduce a publishable package for Discord integrations with no API yet.
