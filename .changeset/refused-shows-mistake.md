---
"@shivaedev/build": patch
---

### Changed

- When `generate` refuses a module, it now also prints the compile errors in the files behind it, and tells you when an operation's `run` is an arrow instead of a generator method.
