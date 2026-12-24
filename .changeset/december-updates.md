---
"@shivaedev/jobs": minor
"@shivaedev/platform": minor
"@shivaedev/test-kits": minor
"@shivaedev/deploy": minor
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`. Its schema stays at version 49, so no migration runs.
- `@shivaedev/platform`: The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`.
- `@shivaedev/test-kits`: The `pg-boss` peer moves from 12.42.1 to 12.42.2. Install `pg-boss@12.42.2`.
- `@shivaedev/deploy`: The `railway` peer moves from 3.23.1 to 3.26.0. Install `railway@3.26.0`. The `railway/iac` builders that `@shivaedev/deploy` uses are unchanged.

### Changed

- `@shivaedev/create-app`: An install in a new app no longer ends with a list of packages whose agent skills await approval, because `shivaedev-skills` brings the skills. An existing app gets the same with `skills: { dirs: [] }` in `pnpm-workspace.yaml` and pnpm 12.30 or later.
