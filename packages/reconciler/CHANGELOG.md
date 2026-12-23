# Changelog

## 0.4.7 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.18.0 to 0.18.1.

## 0.4.6 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.17.0 to 0.18.0.

## 0.4.5 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.16.0 to 0.17.0.

## 0.4.4 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.15.2 to 0.16.0.

## 0.4.3 - 2026-12-23

### Changed

- Update `@shivaedev/changes` from 0.15.1 to 0.15.2.

## 0.4.2 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.4.1 - 2026-12-08

### Changed

- Update `@shivaedev/changes` from 0.14.4 to 0.15.0.

## 0.4.0 - 2026-12-07

### Added

- `run` and `each` are traced as `Reconciler.run` and `Reconciler.each`, and every read-and-act pass as `Reconciler.pass`.

## 0.3.8 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.3.7 - 2026-12-07

### Changed

- Update `@shivaedev/changes` from 0.14.2 to 0.14.3.

## 0.3.6 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.3.5 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.3.4 - 2026-11-19

### Changed

- Update `@shivaedev/changes` from 0.13.0 to 0.14.0.

## 0.3.3 - 2026-11-18

### Changed

- Update `@shivaedev/changes` from 0.12.0 to 0.13.0.

## 0.3.2 - 2026-11-11

### Changed

- Update `@shivaedev/changes` from 0.11.1 to 0.12.0.

## 0.3.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.3.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.2.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.2.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.1.0 - 2026-11-03

### Added

- Run scoped background reconciliation at startup, on changes keys or at a reported due time, with merged pending wakes and no polling interval.
- Supervise failures independently with readable state, typed termination, resume and optional application-owned failure persistence.
- Run keyed actions once while each key remains present, interrupting removed work and isolating child failures.
