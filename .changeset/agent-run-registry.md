---
"@shivaedev/agent": minor
"@shivaedev/agent-claude-code": minor
"@shivaedev/agent-codex": patch
"@shivaedev/agent-opencode": minor
"@shivaedev/agent-pi": patch
---

### Added

- `@shivaedev/agent`: `makeRunRegistry` in `runRegistry.ts` holds an adapter's live runs and acceptance evidence. `failuresFor(backend)` in `failures.ts` builds the shared failures under one backend name, and `rawFor(source)` in `eventData.ts` builds raw event data.

### Changed

- `@shivaedev/agent-pi`: Runs and acceptance evidence live in the shared run registry, and failures and raw event data come from the shared constructors.
- `@shivaedev/agent-codex`: Failures and raw event data come from the shared constructors.
- `@shivaedev/agent-opencode`: A rejected prompt is recorded as not-accepted evidence for `reconcile`.

### Breaking

- `@shivaedev/agent-opencode`: A second submission of an operation ID this Layer already attempted fails with `ProtocolFailure` "operation already attempted; reconcile instead". Before, a retry was accepted until the first submission was acknowledged. Call `reconcile(operationId)` instead of resubmitting.
- `@shivaedev/agent-claude-code`: A second submission of an operation ID this instance already attempted fails with `ProtocolFailure` "operation already attempted; reconcile instead". Before, it awaited the first submission's acknowledgement. Call `reconcile(operationId)` instead of resubmitting.
- `@shivaedev/agent-claude-code`: A run's event replay and transcript are dropped when the run's scope closes. Afterwards, reads on its receipt fail with `ProtocolFailure` and `inspect` returns missing evidence. Its acknowledgement stays reconcilable for the backend instance's lifetime. Keep the run's scope open until you have read its events and transcript.
