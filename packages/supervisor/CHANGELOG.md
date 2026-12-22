# Changelog

## 0.5.7 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.5.6 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.

## 0.5.5 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.

## 0.5.4 - 2026-12-09

### Changed

- restart delays are jittered, and the `backoff` state's `delay` is the jittered wait. They still double from `initial` up to `maximum`.

## 0.5.3 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.5.2 - 2026-12-08

### Changed

- starts supervised children through `@shivaedev/command`.

## 0.5.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.5.0 - 2026-11-21

### Breaking

- import from `@shivaedev/supervisor/spawn.ts` instead of `@shivaedev/supervisor/adapters/spawn.ts`, which moved out of `adapters/`.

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

## 0.2.0 - 2026-11-03

### Added

- Supervise local application processes in per-attempt Effect scopes, with readiness deadlines, captured stdout and stderr, capped exponential restart backoff, and graceful shutdown that escalates to SIGKILL.
- Decode JSON readiness handshakes, compose dependency start order in application Effects, and observe current readiness and typed failures through native Effect values.

## 0.1.0 - 2026-11-03

### Added

- Publish a package skeleton with no API yet.
