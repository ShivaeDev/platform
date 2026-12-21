---
"@shivaedev/script": minor
---

### Breaking

- `defineScript` takes `import.meta` first: write `defineScript(import.meta, { args, run })`. It starts the script only when its file, or a `bin` of its package, is what Node was started with. A module that another file imports to start it no longer does.

### Added

- `defineScript` names the script after its file or its `bin`, answers `--version` from `package.json`, takes a `description` and native `subcommands`, and returns the native command so a test can run it.

### Changed

- `defineScript` prints a typed failure as `<name>: <message>` on stderr with the message of each cause, in place of a log line with a stack trace. `Runtime.errorExitCode` on the error class sets the exit code.
