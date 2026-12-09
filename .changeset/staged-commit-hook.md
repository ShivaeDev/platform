---
"@shivaedev/quality": minor
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/quality`: `quality hooks pre-commit` runs only Biome's lint and format checks on the staged content of the staged files, everywhere, including a Claude Code cloud session, so a commit takes seconds. It no longer runs `quality lint`, the staged baseline count check or the `typecheck` and `quality:commit` scripts. Remove `preCommit` from `quality.config.ts`, which now rejects the key, and remove a `quality:commit` script that only the hook ran. Run `quality ci` or the repository's `ready` script before a pull request, and let CI run it on every change. `quality lint` notes a baseline count that allows more than its file has instead of the hook refusing it; lower it with `quality baseline tighten --staged` in the commit that fixes the debt.

### Changed

- `@shivaedev/create-app`: a generated app's first commit and the starter docs describe the hook as Biome on the staged files; `pnpm ready` stays the full local gate.
