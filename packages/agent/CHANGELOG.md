# Changelog

## 0.6.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.6.0 - 2026-12-08

### Breaking

- `makeRunRegistry` no longer takes `capacity` or `timeToLive`. Delete them; the registry keeps at most 10,000 attempts, evicting the oldest, for 24 hours after each attempt's latest set.
- the `RunRetention` type is gone from `@shivaedev/agent/runRegistry.ts`. Delete its imports.

## 0.5.0 - 2026-12-07

### Added

- `makeRunRegistry` in `runRegistry.ts` holds an adapter's live runs and acceptance evidence. `failuresFor(backend)` in `failures.ts` builds the shared failures under one backend name, and `rawFor(source)` in `eventData.ts` builds raw event data.
- `makeRunRegistry` accepts `capacity` (default 10,000) and `timeToLive` (default 24 hours) to bound how many attempts it remembers and for how long.

### Changed

- the run registry no longer grows for the life of the process. An attempt's claim and evidence expire together; afterwards `claim` accepts the operation again and `reconcile` reports it as uncertain. An open run is always refused.

## 0.4.4 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.4.3 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.4.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.4.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.4.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.3.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.3.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.2.0 - 2026-11-04

### Added

- Negotiate coding-agent requirements before provider calls and expose a typed run facade with explicit optional feature implementations.
- Define Schema receipts, execution observations, acceptance reconciliation, events and failures without provider SDK or persistence dependencies.

## 0.1.0 - 2026-11-03

### Added

- Publish a package skeleton with no API yet.
