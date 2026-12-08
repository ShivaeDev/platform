---
"@shivaedev/command": minor
---

### Added

- `@shivaedev/command`: `RunningCommand.isRunning` answers at once whether a started child is still running, from the same `effect/process` handle that `exitCode` waits on. An app that kept its own `Deferred` of the exit or polled a forked `exitCode` fiber to check on a child reads `isRunning` instead.
