# Changelog

## 0.10.2 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.10.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.10.0 - 2026-12-10

### Breaking

- The `@earendil-works/pi-coding-agent` peer moves from 1.7.0 to 1.8.0. Install `@earendil-works/pi-coding-agent@1.8.0`.

## 0.9.0 - 2026-12-09

### Added

- `PiSdk` from `@shivaedev/agent-pi/PiSdk.ts` is the Pi SDK port the adapter reads from its environment, so an application or kit can provide its own SDK with `Layer.succeed(PiSdk, { use })`; the default loads the optional Pi peer.

### Breaking

- `@shivaedev/agent-pi/adapters/runtime.ts` moves to `@shivaedev/agent-pi/adapters/openRuntime.ts`, and `loadSdk` moves from it to `@shivaedev/agent-pi/adapters/loadSdk.ts`. To migrate, import `openRuntime` and `loadSdk` from their new modules.

## 0.8.2 - 2026-12-08

### Changed

- Update `@shivaedev/agent` from 0.5.0 to 0.6.0.

## 0.8.1 - 2026-12-07

### Changed

- Runs and acceptance evidence live in the shared run registry, and failures and raw event data come from the shared constructors.

## 0.8.0 - 2026-12-07

### Breaking

- The `@earendil-works/pi-coding-agent` peer moves from 1.5.2 to 1.7.0. Install `@earendil-works/pi-coding-agent@1.7.0`.

## 0.7.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.7.0 - 2026-11-21

### Breaking

- import from `@shivaedev/agent-pi/failure.ts` instead of `@shivaedev/agent-pi/adapters/failure.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-pi/mapping.ts` instead of `@shivaedev/agent-pi/adapters/mapping.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-pi/messageEvents.ts` instead of `@shivaedev/agent-pi/adapters/messageEvents.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-pi/textOf.ts` instead of `@shivaedev/agent-pi/adapters/textOf.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-pi/thinkingLevel.ts` instead of `@shivaedev/agent-pi/adapters/thinkingLevel.ts`, which moved out of `adapters/`.

## 0.6.3 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.6.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.6.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.6.0 - 2026-11-06

### Breaking

- Import the thinking-level adapter from `adapters/thinkingLevel.ts` instead of `adapters/effort.ts`.

## 0.5.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.4.0 - 2026-11-04

### Fixed

- Acknowledge Pi's accepted prompt dispositions, complete handled initial prompts without waiting for a run, and preserve active runs when input is handled or queued.
- Treat prompt rejection before a disposition as refusal and resolution without a disposition as uncertain acceptance.
- Report aborted settlements as interrupted while preserving final assistant failures.

### Breaking

- Require Pi's coding-agent SDK 1.4.0. Consumers must upgrade their `@earendil-works/pi-coding-agent` peer dependency before using this adapter release. Terminal execution events now arrive at `agent_settled`; consumers reading raw `agent_end` events must wait for settlement to determine the run outcome.

## 0.3.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.3.0 - 2026-11-04

### Added

- Run embedded Pi sessions through the shared agent port, with preflight acceptance, file-backed resume, credential-aware models, distinct follow-up and steering delivery, scoped abort and disposal, and provider event conversion. Keep retrying runs open and preserve unmapped events as raw payloads. The Pi coding-agent SDK is an optional peer; image input and transcript reads remain unsupported.

## 0.2.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.1.0 - 2026-11-03

### Added

- Publish a package skeleton with no API yet.
