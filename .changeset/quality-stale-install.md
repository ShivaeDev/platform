---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: `quality hooks pre-commit` and `quality lint` stop before running any tool when a pnpm project's `node_modules/.pnpm/lock.yaml` differs from `pnpm-lock.yaml` or `node_modules` is missing, with `dependencies are out of date: run pnpm install.` and a `help:` line, instead of an opaque error from a tool older than the lockfile pins.
