# @shivaedev/command

This package is the one way in which Platform code starts a child process and reads what it printed, whether the child runs to its end or serves for as long as a scope lasts.

When goals conflict, they win in this order:

1. **Native Effect.** The package runs on `effect/process`, takes its spawner from the environment and keeps scope and interruption intact, so an interrupted caller never leaves its child running.
2. **Failures that are typed and safe to log.** A non-zero exit fails with its code and a bounded end of stderr, and never with the arguments, which may carry secrets.
3. **A small API.** One running command hands out its output as lines and builds the collected result from the same output. The package does not grow a mode for one caller.
