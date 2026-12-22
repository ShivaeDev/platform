# Changelog

## 0.7.10 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.19.0 to 0.20.0.

## 0.7.9 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.

## 0.7.8 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.7.7 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.

## 0.7.6 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.16.3 to 0.17.0.

## 0.7.5 - 2026-12-13

### Changed

- Update `@shivaedev/http` from 0.16.2 to 0.16.3.

## 0.7.4 - 2026-12-09

### Changed

- Update `@shivaedev/http` from 0.16.1 to 0.16.2.

## 0.7.3 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.
- Update `@shivaedev/http` from 0.16.0 to 0.16.1.

## 0.7.2 - 2026-12-08

### Changed

- starts `opencode serve` through `@shivaedev/command`.

### Fixed

- the loopback server that answers OpenCode's tool requests serves them through `fetchRoute` and reads each request body within 1 MiB, answering a larger one 413 before the MCP server is built or any tool runs. Before, a body up to the MCP SDK's own 4 MiB cap reached the tool.

## 0.7.1 - 2026-12-08

### Changed

- Update `@shivaedev/agent` from 0.5.0 to 0.6.0.
- Update `@shivaedev/http` from 0.14.0 to 0.15.0.

## 0.7.0 - 2026-12-07

### Changed

- A rejected prompt is recorded as not-accepted evidence for `reconcile`.

### Breaking

- A second submission of an operation ID this Layer already attempted fails with `ProtocolFailure` "operation already attempted; reconcile instead". Before, a retry was accepted until the first submission was acknowledged. Call `reconcile(operationId)` instead of resubmitting.

## 0.6.8 - 2026-12-07

### Changed

- traced operations are named `AgentOpencode.makeOpencodeServer`, `AgentOpencode.openOpencodeSession` and `AgentOpencode.listOpencodeModels` instead of `OpenCode.*`; update trace filters that match the old names.

## 0.6.7 - 2026-12-07

### Fixed

- A request to the OpenCode server that has no answer within 60 seconds now fails typed instead of hanging, and an answer larger than 8 MiB fails typed instead of being read into memory without limit. A model listing fails with `BackendUnavailable` and `ProtocolFailure` respectively.
- An event line on OpenCode's event stream longer than 16 MiB now fails the open runs' events with `ProtocolFailure` instead of growing the event buffer without limit.

## 0.6.6 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.11.0 to 0.12.0.

## 0.6.5 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.10.1 to 0.11.0.

## 0.6.4 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.10.0 to 0.10.1.

## 0.6.3 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.9.4 to 0.10.0.

## 0.6.2 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.6.1 - 2026-11-21

### Changed

- Update `@shivaedev/http` from 0.9.2 to 0.9.3.

## 0.6.0 - 2026-11-21

### Breaking

- import from `@shivaedev/agent-opencode/MessageUpdatedProperties.ts` instead of `@shivaedev/agent-opencode/adapters/MessageUpdatedProperties.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/OpencodeRequest.ts` instead of `@shivaedev/agent-opencode/adapters/OpencodeRequest.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/listeningUrl.ts` instead of `@shivaedev/agent-opencode/adapters/listeningUrl.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/mapping.ts` instead of `@shivaedev/agent-opencode/adapters/mapping.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/messageAuthors.ts` instead of `@shivaedev/agent-opencode/adapters/messageAuthors.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/openSseBuffer.ts` instead of `@shivaedev/agent-opencode/adapters/openSseBuffer.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/openTurnBoundary.ts` instead of `@shivaedev/agent-opencode/adapters/openTurnBoundary.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/opencodePlugin.config.ts` instead of `@shivaedev/agent-opencode/adapters/opencodePlugin.config.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/partEvents.ts` instead of `@shivaedev/agent-opencode/adapters/partEvents.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/projection.ts` instead of `@shivaedev/agent-opencode/adapters/projection.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/protocol.ts` instead of `@shivaedev/agent-opencode/adapters/protocol.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/protocolParts.ts` instead of `@shivaedev/agent-opencode/adapters/protocolParts.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/sessionFrames.ts` instead of `@shivaedev/agent-opencode/adapters/sessionFrames.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/toolEvents.ts` instead of `@shivaedev/agent-opencode/adapters/toolEvents.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/toolSessions.ts` instead of `@shivaedev/agent-opencode/adapters/toolSessions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-opencode/wireName.ts` instead of `@shivaedev/agent-opencode/adapters/wireName.ts`, which moved out of `adapters/`.

## 0.5.5 - 2026-11-20

### Changed

- Update `@shivaedev/http` from 0.9.1 to 0.9.2.

## 0.5.4 - 2026-11-20

### Changed

- Update `@shivaedev/http` from 0.9.0 to 0.9.1.

## 0.5.3 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.5.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.5.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.5.0 - 2026-11-06

### Breaking

- Import the tool naming adapter from `adapters/wireName.ts` instead of `adapters/toolNames.ts`.

## 0.4.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.3.2 - 2026-11-05

### Changed

- Update `@shivaedev/http` from 0.6.1 to 0.7.0.

## 0.3.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.
- Require `@modelcontextprotocol/sdk` 1.32.0 as the optional peer. It fixes the SDK advisories GHSA-6qxp-vccf-f47h, GHSA-6prh-2h8m-c8cw, GHSA-22jm-h49p-29qw and GHSA-rvq5-wwqv-78pq; install 1.32.0 alongside the OpenCode agent.

## 0.3.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.2.0 - 2026-11-04

### Added

- OpenCode backend for the shared agent port with HTTP and SSE transport, scoped session events, queued and active text delivery, abort, model discovery and session-bound MCP tools. Image input and transcript history remain explicitly unsupported. Requires the OpenCode executable; the MCP SDK is an optional peer for the tool bridge.

## 0.1.0 - 2026-11-03

### Added

- Publish a package skeleton with no API yet.
