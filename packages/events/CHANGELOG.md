# Changelog

## 0.5.10 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.66.0 to 0.66.1.

## 0.5.9 - 2026-12-22

### Changed

- Update `@shivaedev/sql` from 0.65.0 to 0.66.0.

## 0.5.8 - 2026-12-22

### Changed

- Update `@shivaedev/sql` from 0.64.0 to 0.65.0.

## 0.5.7 - 2026-12-22

### Changed

- Update `@shivaedev/sql` from 0.63.2 to 0.64.0.

## 0.5.6 - 2026-12-21

### Changed

- Update `@shivaedev/sql` from 0.63.1 to 0.63.2.

## 0.5.5 - 2026-12-13

### Changed

- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.5.4 - 2026-12-09

### Changed

- Update `@shivaedev/sql` from 0.62.1 to 0.63.0.

## 0.5.3 - 2026-12-08

### Changed

- Update `@shivaedev/sql` from 0.62.0 to 0.62.1.

## 0.5.2 - 2026-12-08

### Changed

- Update `@shivaedev/sql` from 0.61.0 to 0.62.0.

## 0.5.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.1 to 0.61.0.

## 0.5.0 - 2026-12-07

### Added

- `catchUp` and `rebuild` run in `Events.catchUp` and `Events.rebuild` spans, beside the existing `Events.append` and `Events.readEvents` spans.

### Changed

- Stored rows decode through `SqlSchema`, and event payloads encode to JSON through `Schema.fromJsonString` before they reach PostgreSQL.

## 0.4.23 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.4.22 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.59.0 to 0.59.1.

## 0.4.21 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.4.20 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.57.0 to 0.58.0.

## 0.4.19 - 2026-12-06

### Changed

- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.

## 0.4.18 - 2026-11-22

### Changed

- Update `@shivaedev/sql` from 0.55.0 to 0.56.0.

## 0.4.17 - 2026-11-21

### Changed

- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.

## 0.4.16 - 2026-11-21

### Changed

- Update `@shivaedev/sql` from 0.53.0 to 0.54.0.

## 0.4.15 - 2026-11-20

### Changed

- Update `@shivaedev/sql` from 0.52.0 to 0.53.0.

## 0.4.14 - 2026-11-20

### Changed

- Update `@shivaedev/sql` from 0.51.0 to 0.52.0.

## 0.4.13 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.4.12 - 2026-11-19

### Changed

- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.

## 0.4.11 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.

## 0.4.10 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.47.0 to 0.48.0.

## 0.4.9 - 2026-11-11

### Changed

- appends, catch-up and rebuild call `transact` without an identity `onSqlError` and need the `@shivaedev/sql` release that allows it; their behavior is unchanged.

## 0.4.8 - 2026-11-08

### Changed

- Update `@shivaedev/sql` from 0.46.3 to 0.46.4.

## 0.4.7 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.

## 0.4.6 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.4.5 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.4.4 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.

## 0.4.3 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.

## 0.4.2 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.43.0 to 0.44.0.

## 0.4.1 - 2026-11-05

### Changed

- Update `@shivaedev/sql` from 0.42.0 to 0.43.0.

## 0.4.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.3.4 - 2026-11-05

### Changed

- Update `@shivaedev/sql` from 0.40.0 to 0.41.0.

## 0.3.3 - 2026-11-04

### Changed

- Update `@shivaedev/sql` from 0.39.0 to 0.40.0.

## 0.3.2 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.3.1 - 2026-11-04

### Changed

- Update `@shivaedev/sql` from 0.37.0 to 0.38.0.

## 0.3.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.2.0 - 2026-11-04

### Added

- Accept empty event batches in `append` to record durable request receipts at the existing stream version without appending events, running projections or publishing change keys. Retries retain the original receipt version after later events.

## 0.1.1 - 2026-11-03

### Changed

- Update `@shivaedev/sql` from 0.35.0 to 0.36.0.

## 0.1.0 - 2026-11-03

### Added

- Keep optional durable feature history with versioned Effect Schema events, stable request ids and expected stream versions on PostgreSQL. Project through SQL repositories in the append transaction, rebuild read models with database-only projections and upcast historical payloads. Per-stream projection progress keeps late commits eligible for catch-up.
