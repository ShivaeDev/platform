---
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/create-app`: A generated app's `typecheck` script no longer runs `pnpm generate` first. `quality lint` already generates before it reads the sources, so `pnpm ready`, CI and the commit hook generated twice; installing still generates through `prepare`. Run `pnpm generate` or `pnpm lint` before a bare `pnpm typecheck` after changing an operation's `run`.
