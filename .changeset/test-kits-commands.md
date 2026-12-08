---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `@shivaedev/test-kits/process/adapters/commands.ts` builds and changes the commands a stand-in `ChildProcessSpawner` or a library such as `McpClient.stdio` receives. `rewriteCommand(command, change)` adds environment variables to any command or changes a single command's executable and arguments, and `nodeCommand(args, options)` builds a command for the story's own Node binary, so a kit no longer imports `ChildProcess` and needs no `effect/process-starts` exception.
