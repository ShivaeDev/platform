---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `@shivaedev/test-kits/process/commands.ts` changes the commands a stand-in `ChildProcessSpawner` receives. `rewriteCommand(command, change)` adds environment variables to any command, replacing those with the same name, or changes a single command's executable and arguments while keeping its other options, so a kit no longer imports `ChildProcess` and needs no `effect/process-starts` exception.
