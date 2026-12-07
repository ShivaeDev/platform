---
"@shivaedev/identity": patch
---

### Fixed

- `defineSeed`'s SQL client now carries the application client's snake_case to camelCase name transforms, so application services and repositories that `run` evaluates read and write their rows as they do in the host.
