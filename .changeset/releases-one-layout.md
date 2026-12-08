---
"@shivaedev/releases": minor
---

### Breaking

- `@shivaedev/releases`: `.changeset/changesets.config.ts` no longer takes `packages`; release planning always reads `packages/*` and `examples/*`. Delete `packages` from `defineConfig`, and move any package outside those folders into one of them.
- `@shivaedev/releases`: `.changeset/changesets.config.ts` no longer takes `versionFloors`, and `nextVersion` no longer takes a floor. Set a moved package's manifest version to its latest published version instead.
- `@shivaedev/releases`: `computePlan`, `planDiff`, `validateDiff`, `planRelease`, `readWorkspace` and `readHistory` no longer take a config, and `checkRepository` takes `(root, baseRef?)`. Drop the config argument; only `applyRelease` takes one, for its hooks. `packagePatterns(config)` is replaced by the `packageFolders` constant.
- `@shivaedev/releases`: `collectReleaseNotes` is gone, and `collectMigrationNotes` moves from `releaseNotes.ts` to `@shivaedev/releases/collectMigrationNotes.ts`. Build release notes from `collectMigrationNotes` and each package's changelog section.
- `@shivaedev/releases`: `collectChangelog` and `collectPackageNotes` require the package's published dependency names. Pass `[]` for a package without any.
