# @shivaedev/command

This package is the one way in which Platform code starts a child process and reads what it printed, whether the child runs to its end or serves for as long as a scope lasts.

When goals conflict, they win in this order:

1. **No child outlives its caller.** Scope and interruption stay intact, so an interrupted caller never leaves its child running.
2. **Failures that are typed and safe to log.** A non-zero exit fails with its code and a bounded end of stderr, and never with the arguments, which may carry secrets.
3. **A small API.** The package does not grow a mode for one caller.
