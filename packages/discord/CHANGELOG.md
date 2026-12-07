# Changelog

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
