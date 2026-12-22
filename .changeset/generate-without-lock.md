---
"@shivaedev/build": patch
---

### Changed

- `shivaedev-build generate` no longer takes the machine-wide heavy lock, so it no longer waits behind another project's lint, tests or build, and neither does a `pnpm install` whose `prepare` script runs it.
