# @shivaedev/command

This package is the one way Platform code starts a child process, whether it runs to completion or serves for as long as a scope lasts, and reads what it printed. Before it, every tool package and process host kept its own copy of the same scoped spawn, stdout and stderr handling and exit-code check, and each copy drifted in how it reported failures and stopped its child.

Native Effect wins first: the package runs on `effect/process`, takes its spawner from the environment and keeps scope and interruption intact, so an interrupted caller never leaves its child running. Typed, log-safe failures come second: a non-zero exit fails as `CommandFailed` with the exit code and a bounded stderr excerpt, and never with the arguments, which may carry secrets. A small API comes third: one running command hands out its output as a stream of lines and builds the collected result from the same output, callers map `CommandFailed` into their own domain failure once, and the package does not grow per-caller modes. Restart policy, readiness contracts and backoff belong to `@shivaedev/supervisor`, which starts its children here.

Read the [README](README.md) for usage, and the repository's [AGENTS.md](../../AGENTS.md) for checks and releases.
