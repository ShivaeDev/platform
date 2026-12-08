---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `effect/process-starts` checks `test-support/` kits too, so a kit that imports `node:child_process` or `ChildProcess` from `effect/process` as a value is reported. Migrate the kit to `runCommand` or `commandOutput` from `@shivaedev/command/runCommand.ts` for a command that runs to completion, and to `startCommand` for a server, worker or other child the kit signals or reads while it runs.
