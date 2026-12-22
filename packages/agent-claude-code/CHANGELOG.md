# Changelog

## 0.12.0 - 2026-12-22

### Breaking

- The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.335 to 0.3.347. Install `@anthropic-ai/claude-agent-sdk@0.3.347`. The SDK now ends a run as failed when auto mode could not check one of its actions; set `CLAUDE_CODE_DISABLE_UNCHECKED_ACTIONS_ERROR=1` to keep the old outcome.

## 0.11.0 - 2026-12-10

### Breaking

- The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.334 to 0.3.335. Install `@anthropic-ai/claude-agent-sdk@0.3.335`.

## 0.10.0 - 2026-12-09

### Breaking

- The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.333 to 0.3.334. Install `@anthropic-ai/claude-agent-sdk@0.3.334`.

## 0.9.1 - 2026-12-08

### Changed

- Update `@shivaedev/agent` from 0.5.0 to 0.6.0.

## 0.9.0 - 2026-12-07

### Changed

- Keep a run's scope open until you have read its events and transcript; once the scope closes, reads on its receipt fail with `ProtocolFailure` while its acknowledgement stays reconcilable.

### Fixed

- The provider stream is consumed by a fiber in the session's scope, so the transcript repair after the stream ends keeps the caller's services and tracing, and closing the session interrupts the consumer.

### Breaking

- A second submission of an operation ID this instance already attempted fails with `ProtocolFailure` "operation already attempted; reconcile instead". Before, it awaited the first submission's acknowledgement. Call `reconcile(operationId)` instead of resubmitting.
- A run's event replay and transcript are dropped when the run's scope closes. Afterwards, reads on its receipt fail with `ProtocolFailure` and `inspect` returns missing evidence. Its acknowledgement stays reconcilable for the backend instance's lifetime.
- The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.332 to 0.3.333. Install `@anthropic-ai/claude-agent-sdk@0.3.333`. The SDK now sends MCP servers that Claude Code runs or connects to over stdin by default (`mcpServersDelivery: 'initialize'`), which needs Claude Code 2.1.326 or newer. The tool server this package binds runs in process and is not affected. Application code that starts the SDK itself with such servers and an older Claude Code through `pathToClaudeCodeExecutable` sets `mcpServersDelivery: 'argv'` or updates that Claude Code.

## 0.8.0 - 2026-12-07

### Breaking

- `claudeCodeLayer` and `makeClaudeBackend` read `SecureRandom` from Effect's environment for the UUID of each input they send. The server's app host provides it; elsewhere add `Layer.provide(SecureRandom.layerWebCrypto)` from `effect/crypto`, or `NodeCrypto.layer`.

## 0.7.0 - 2026-12-07

### Breaking

- The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.325 to 0.3.332. Install `@anthropic-ai/claude-agent-sdk@0.3.332`. In auto mode, input queued while a turn runs now counts as the person's own message in every environment, including where Claude Code fetches no feature flags. Application code that calls the SDK's `Query.setPermissionMode()` itself now gets `{ mode }` or `undefined` back instead of `void`.

## 0.6.2 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.6.1 - 2026-11-21

### Changed

- Align published dependency requirements with the workspace.

## 0.6.0 - 2026-11-21

### Breaking

- import from `@shivaedev/agent-claude-code/ClaudeProvider.ts` instead of `@shivaedev/agent-claude-code/adapters/ClaudeProvider.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/blocks.ts` instead of `@shivaedev/agent-claude-code/adapters/blocks.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/mirrorKeys.ts` instead of `@shivaedev/agent-claude-code/adapters/mirrorKeys.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/openSessionMapping.ts` instead of `@shivaedev/agent-claude-code/adapters/openSessionMapping.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/openSubsessions.ts` instead of `@shivaedev/agent-claude-code/adapters/openSubsessions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/openTurnUsage.ts` instead of `@shivaedev/agent-claude-code/adapters/openTurnUsage.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/openWorkflowNodes.ts` instead of `@shivaedev/agent-claude-code/adapters/openWorkflowNodes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/rateLimitEvent.ts` instead of `@shivaedev/agent-claude-code/adapters/rateLimitEvent.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/rawPayload.ts` instead of `@shivaedev/agent-claude-code/adapters/rawPayload.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/sessionLanes.ts` instead of `@shivaedev/agent-claude-code/adapters/sessionLanes.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/sessionOptions.ts` instead of `@shivaedev/agent-claude-code/adapters/sessionOptions.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/spilledPreview.ts` instead of `@shivaedev/agent-claude-code/adapters/spilledPreview.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/subsessionEndings.ts` instead of `@shivaedev/agent-claude-code/adapters/subsessionEndings.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/systemEvents.ts` instead of `@shivaedev/agent-claude-code/adapters/systemEvents.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/toolIdentity.ts` instead of `@shivaedev/agent-claude-code/adapters/toolIdentity.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/transcriptEvents.ts` instead of `@shivaedev/agent-claude-code/adapters/transcriptEvents.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/workflowAdoption.ts` instead of `@shivaedev/agent-claude-code/adapters/workflowAdoption.ts`, which moved out of `adapters/`.
- import from `@shivaedev/agent-claude-code/workflowIdentity.ts` instead of `@shivaedev/agent-claude-code/adapters/workflowIdentity.ts`, which moved out of `adapters/`.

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

- Import the tool server adapter from `adapters/makeToolServer.ts` instead of `adapters/toolServer.ts`.

## 0.4.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.3.0 - 2026-11-04

### Added

- Implement the shared agent port for Claude Code with native session resume, distinct queued input and priority-now steering, interruption and scoped query cleanup.
- Bind application MCP tools and convert provider messages, child lineage, usage and cost into shared agent events.
- Reconcile stream, mirror and repair transcript lanes by provider UUID, declaring missing and spilled output as explicit gaps. Keep the Claude and MCP SDKs optional peers; image input and model discovery remain unsupported.

## 0.2.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.1.0 - 2026-11-03

### Added

- Publish a package skeleton with no API yet.
