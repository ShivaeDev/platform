# @shivaedev/command

This package is the one way Platform code runs a child process to completion and reads what it printed. Before it, every tool package kept its own copy of the same scoped spawn, concurrent stdout and stderr collection and exit-code check, and each copy drifted in how it reported failures.

Native Effect wins first: the package runs on `effect/process`, takes its spawner from the environment and keeps scope and interruption intact, so an interrupted caller never leaves its child running. Typed, log-safe failures come second: a non-zero exit fails as `CommandFailed` with the exit code and a bounded stderr excerpt, and never with the arguments, which may carry secrets. A small API comes third: callers map `CommandFailed` into their own domain failure once, and the package does not grow per-caller options. Long-running supervised processes belong to `@shivaedev/supervisor`, not here.

Read the [README](README.md) for usage, and the repository's [AGENTS.md](../../AGENTS.md) for checks and releases.
