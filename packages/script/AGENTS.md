# @shivaedev/script

This package is the one entry point for scripts and command line tools, so each stays a short Effect program. It owns the start in Node, the name and version, argument parsing, failure messages and the scope around the work; serving an application belongs to `server`.

Correct scope closure and interruption come first, then native composition, then a small public surface. A script provides its application's Layers inside its `run` effect; do not grow a second service or configuration model here.
