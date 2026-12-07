---
"@shivaedev/releases": minor
---

### Breaking

- `@shivaedev/releases`: `ChangesetError` from `@shivaedev/releases/error.ts` is now `ReleaseError`, with the tag `"ReleaseError"`. Import `ReleaseError` instead, and change `Effect.catchTag("ChangesetError", …)` to `Effect.catchTag("ReleaseError", …)`. Release hooks that fail with it construct `new ReleaseError({ message })`.

### Changed

- `@shivaedev/releases`: spans use the `Releases.` prefix in place of `Changesets.`. Update dashboards and alerts that match these names:
  - `Changesets.applyCommand` → `Releases.applyCommand`
  - `Changesets.applyRelease` → `Releases.applyRelease`
  - `Changesets.checkCommand` → `Releases.checkCommand`
  - `Changesets.checkPackageFiles` → `Releases.checkPackageFiles`
  - `Changesets.checkReleaseCoverage` → `Releases.checkReleaseCoverage`
  - `Changesets.checkRepository` → `Releases.checkRepository`
  - `Changesets.collectChangelog` → `Releases.collectChangelog`
  - `Changesets.collectMigrationNotes` → `Releases.collectMigrationNotes`
  - `Changesets.collectPackageNotes` → `Releases.collectPackageNotes`
  - `Changesets.collectReleaseNotes` → `Releases.collectReleaseNotes`
  - `Changesets.computePlan` → `Releases.computePlan`
  - `Changesets.decodePackage` → `Releases.decodePackage`
  - `Changesets.directories` → `Releases.directories`
  - `Changesets.git` → `Releases.git`
  - `Changesets.historyBase` → `Releases.historyBase`
  - `Changesets.historyChangeset` → `Releases.historyChangeset`
  - `Changesets.historyPackage` → `Releases.historyPackage`
  - `Changesets.loadConfig` → `Releases.loadConfig`
  - `Changesets.nextVersion` → `Releases.nextVersion`
  - `Changesets.parseDeclarations` → `Releases.parseDeclarations`
  - `Changesets.parseVersion` → `Releases.parseVersion`
  - `Changesets.planCommand` → `Releases.planCommand`
  - `Changesets.planDiff` → `Releases.planDiff`
  - `Changesets.planRelease` → `Releases.planRelease`
  - `Changesets.readChangesets` → `Releases.readChangesets`
  - `Changesets.readHistory` → `Releases.readHistory`
  - `Changesets.readOptional` → `Releases.readOptional`
  - `Changesets.readWorkspace` → `Releases.readWorkspace`
  - `Changesets.releaseWrites` → `Releases.releaseWrites`
  - `Changesets.requestedBumps` → `Releases.requestedBumps`
  - `Changesets.runCommand` → `Releases.runCommand`
  - `Changesets.uncoveredChangeset` → `Releases.uncoveredChangeset`
  - `Changesets.uncoveredChangesets` → `Releases.uncoveredChangesets`
  - `Changesets.updatedPackage` → `Releases.updatedPackage`
  - `Changesets.updatedRange` → `Releases.updatedRange`
  - `Changesets.validateDependencies` → `Releases.validateDependencies`
  - `Changesets.validateDependencyRanges` → `Releases.validateDependencyRanges`
  - `Changesets.validateDiff` → `Releases.validateDiff`
  - `Changesets.validateInputs` → `Releases.validateInputs`
  - `Changesets.validatePackage` → `Releases.validatePackage`
  - `Changesets.validateRelease` → `Releases.validateRelease`
  - `Changesets.validateRequest` → `Releases.validateRequest`
