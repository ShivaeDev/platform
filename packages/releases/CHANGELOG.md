# Changelog

## 0.20.5 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.20.4 - 2026-12-31

### Changed

- Publish internal changes that other packages of this release build on.

## 0.20.3 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.20.2 - 2026-12-25

### Changed

- A standing release needs no `.changeset/release-base` any more: `releases check` leaves every later change note for the next release unless it names a package that this release publishes. Delete the file.

## 0.20.1 - 2026-12-23

### Changed

- `releases check` lets a release with a recorded base leave a changeset pending from before that base, as long as the changeset is unchanged on main and names no package the release publishes.

## 0.20.0 - 2026-12-22

### Added

- `applyRelease(root, config?, date?)` takes the date for its new changelog headings, so a tool that regenerates a standing release can keep the date that release already carries.

### Changed

- `releases plan`, `apply` and `check` read the base revision with one Git process instead of one for each manifest and changelog. In Platform, with 49 packages, `releases plan` takes 1.4 instead of 3.2 seconds.
- A release that edits a changeset it leaves pending fails with "Release leaves pending changesets outside its notes".

## 0.19.4 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.19.3 - 2026-12-22

### Changed

- A failure of `releases` begins with `releases: ` and ends with the message of each cause.

## 0.19.2 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.19.1 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.2.0 to 0.3.0.

## 0.19.0 - 2026-12-08

### Breaking

- `.changeset/changesets.config.ts` no longer takes `packages`; release planning always reads `packages/*` and `examples/*`. Delete `packages` from `defineConfig`, and move any package outside those folders into one of them.
- `.changeset/changesets.config.ts` no longer takes `versionFloors`, and `nextVersion` no longer takes a floor. Set a moved package's manifest version to its latest published version instead.
- `computePlan`, `planDiff`, `validateDiff`, `planRelease`, `readWorkspace` and `readHistory` no longer take a config, and `checkRepository` takes `(root, baseRef?)`. Drop the config argument; only `applyRelease` takes one, for its hooks. `packagePatterns(config)` is replaced by the `packageFolders` constant.
- `collectReleaseNotes` is gone, and `collectMigrationNotes` moves from `releaseNotes.ts` to `@shivaedev/releases/collectMigrationNotes.ts`. Build release notes from `collectMigrationNotes` and each package's changelog section.
- `collectChangelog` and `collectPackageNotes` require the package's published dependency names. Pass `[]` for a package without any.

## 0.18.1 - 2026-12-08

### Fixed

- `checkReleaseCoverage` fails a frozen release when a changeset it leaves pending names a package the release publishes, naming the file and asking to let the release PR regenerate. Such a package would otherwise ship the change from main without its note.

## 0.18.0 - 2026-12-07

### Changed

- `releases check` accepts a diff that releases nothing and edits or deletes a pending changeset. A deleted changeset is withdrawn, so `releases plan` and the release coverage check leave it out. A release still cannot rewrite the changesets it leaves pending, beyond adding attribution, and released history stays unchanged.
- git spans are named `Command.runCommand` instead of `Releases.runCommand`.

### Breaking

- `@shivaedev/releases/runCommand.ts` is gone. Import `runCommand` from `@shivaedev/command/runCommand.ts` and pass the directory as `{ cwd }` after the arguments: `runCommand("git", args, { cwd: root })`.

## 0.17.0 - 2026-12-07

### Changed

- spans use the `Releases.` prefix in place of `Changesets.`. Update dashboards and alerts that match these names:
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

### Fixed

- The publishing and merge-queue checks accept a pending changeset that a non-release commit adds on the mainline in the same push or merge group as a release, so a release batched with other merged work publishes and leaves that changeset for the next release.

### Breaking

- `ChangesetError` from `@shivaedev/releases/error.ts` is now `ReleaseError`, with the tag `"ReleaseError"`. Import `ReleaseError` instead, and change `Effect.catchTag("ChangesetError", …)` to `Effect.catchTag("ReleaseError", …)`. Release hooks that fail with it construct `new ReleaseError({ message })`.

## 0.16.0 - 2026-12-07

### Added

- Changeset frontmatter is read as YAML 1.2 with Effect's YAML parser, so flow mappings such as `{ "@scope/pkg": minor }` and YAML double-quoted escapes in package names are accepted, and a YAML syntax error names the parser's reason.

### Breaking

- Frontmatter that was only accepted by the previous line reader is refused: a mapping without white space after its colon (`pkg:minor`, `"@scope/pkg":minor`), a comment without white space before its `#` (`pkg: minor#note`), and a package line indented under the one before it. Add a space after the colon and before `#`, and start every package line at the same indentation.

## 0.15.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.15.0 - 2026-11-21

### Added

- A dependency shell, a public package whose `exports` hold only `./package.json`, now releases as a minor when a package it depends on releases a `### Breaking` entry, and its collected notes repeat each of those Breaking bullets under its own `### Breaking`, prefixed with the dependency's name. The shell's release in `plan --json` lists those dependencies as `breakingDependencies`. Every other dependent keeps its patch.
- `forwardedEntry(owner, entry)` from `@shivaedev/releases/forwardedEntry.ts` renders a Breaking entry as a dependency shell repeats it, so a release-notes builder can tell a repeated bullet from the shell's own.

## 0.14.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.14.1 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.14.0 - 2026-11-10

### Breaking

- `loadConfig` in `@shivaedev/releases/workspace.ts` now requires `Path.Path`; provide it with `NodeServices.layer`.

## 0.13.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.13.0 - 2026-11-06

### Breaking

- Import `packageAttribution` from `@shivaedev/releases/packageAttribution.ts` instead of `@shivaedev/releases/parser.ts`.

## 0.12.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.11.0 - 2026-11-04

### Added

- Configure per-package `versionFloors` to continue a moved package's published version line. Requested and dependent releases bump from the higher of the manifest version and its floor; applying and checking use the same plan without querying npm.

## 0.10.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.10.0 - 2026-11-04

### Breaking

- `parseChangeset` and `parseBody` return synchronous Effect `Result` values. Use Result combinators for pure parsing or wrap their return values with `Effect.fromResult` before yielding or entering an Effect pipeline. Malformed quoted scalars keep their original non-enumerable error cause.

## 0.9.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.8.0 - 2026-11-02

### Fixed

- Collect only each package's attributed bullets in its changelog, release notes and migration checklist. Validate pre-1.0 bumps against that package's own sections. Render package sections and migration bullets through the same renderer.
- Accept adding attribution to legacy pending changesets while preserving their frontmatter and bullet wording; continue rejecting changes to existing owners and released history.
- Validate root-package release configurations against their committed manifest and changelog history, before and after applying a release.

### Breaking

- Attribute every bullet in multi-package changesets with a backticked package name and a colon, for example ``- `@scope/package`: Fix behavior.``. Plain bullets remain valid in single-package changesets. `parseChangeset` entries now include their owning `package`, and their `text` excludes the attribution prefix; consumers should select entries by `package` rather than treating every entry as shared.

## 0.7.0 - 2026-11-02

### Fixed

- Accept pending changesets added later on main when a release records its base in `.changeset/release-base`, including after squash merging. Keep rejecting dropped or rewritten release inputs and notes. Pass the checked main revision as the optional fourth argument to `checkReleaseCoverage` when composing repository validation.
- Reject generated dependency ranges that differ from the planned dependency version, naming the dependent package and range to regenerate.
- Preserve blank lines between indented release-note paragraphs in collected changelogs and migration checklists.
- Reject planning, applying and checking releases with published dependencies on removed packages, including registry version ranges, and name the dependent and removed package. Snapshot plans also reject missing `workspace:` targets without base manifests. Development-only dependencies and private dependents do not block removal.

### Breaking

- `checkReleaseCoverage` now requires `FileSystem.FileSystem` to read the recorded release base. Provide `NodeServices.layer` from `@effect/platform-node`, or add a filesystem layer alongside the existing child-process spawner.
- `planRelease`, `applyRelease`, and the `plan` and `apply` CLI commands now read the Git base to reject removed dependencies even with registry version ranges. Run them in a Git repository with a resolvable `origin/main` or `main` and common history. Effect API callers must provide `ChildProcessSpawner.ChildProcessSpawner` alongside `FileSystem.FileSystem` (for example with `NodeServices.layer`) and handle `GitError` failures from history reads. For Git-free snapshot planning, call `computePlan(packages, sources, previousPackages)` with the base packages explicitly.

## 0.6.3 - 2026-11-01

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.6.2 - 2026-10-31

### Fixed

- Refuse a release check when changesets remain outside the collected notes. Name their commits and require the release PR to regenerate before merging or publishing.

## 0.6.1 - 2026-10-31

### Fixed

- List each moved published workspace dependency with its old and new version in dependency-only changelog entries; keep a package's own changeset notes when present. `collectChangelog` accepts an optional fifth argument with published dependency names to render these details.
- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.

## 0.6.0 - 2026-10-30

### Added

- Print a release migration checklist from `releases apply`, grouped by package with every Breaking entry, followed by new or stricter rules declared under `### Quality rules`. Each quality entry names its rule id and explains how consumers record or fix findings. Releases without either say so in one line.
- Export `collectMigrationNotes` and `collectReleaseNotes` from `releaseNotes.ts` so release PRs and GitHub releases can lead with the same checklist without a tracked migration document.

### Breaking

- `Section` and `Entry.section` from `sections.ts` now include `"Quality rules"` alongside the previous four sections. Add a `"Quality rules"` case to exhaustive section switches and records; keep each rule's id and adoption instructions in that section.

## 0.5.0 - 2026-10-30

### Fixed

- Keep release validation failures in the typed error channel, preserve original failures as non-enumerable causes, and report unsuccessful git commands as string-tagged `GitError` failures. Run git history reads through interruptible child processes and files through the Effect filesystem. Refuse a resolved base without common history instead of falling back to a different branch. Parse CLI commands with Effect CLI and reject unknown arguments with usage text while preserving plan output.
- The pre-1.0 major refusal names its changeset file, and the package-pattern refusal starts with the config path like the other config refusals.

### Breaking

- Return Effects from `parseChangeset`, `parseBody`, `computePlan`, `collectChangelog`, `decodePackage`, `planDiff` and `validateDiff`; yield these functions in an Effect program instead of calling them synchronously. Remove `requireThat` and `attempt`; fail directly with `ChangesetError` and use native Effect or Schema operations for fallible work. Provide `ChildProcessSpawner` alongside `FileSystem` for `readHistory` and `checkRepository`, or supply `NodeServices.layer` in Node applications.

## 0.4.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.4.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/changesets` to `@shivaedev/releases`, and its command from `changesets` to `releases`. Change dependency declarations and imports from `@shivaedev/changesets/...` to `@shivaedev/releases/...`; module paths inside the package are unchanged.

## 0.3.0 - 2026-10-26

### Added

- Accept package renames and removals declared in Breaking changeset notes, preserve released history for in-place renames, and release only remaining package names.

## 0.2.0 - 2026-10-26

### Breaking

- `apply` no longer writes the `release` JSON file in `.changeset/`, and `check` no longer reads it. Consumers should delete that file after their next release. Checks derive releases from deleted base changesets, package versions and dated changelog headings. New packages release from the `0.0.0` placeholder, with consumed changesets present at the base.

## 0.1.3 - 2026-10-25

### Fixed

- Reject each pre-1.0 package's patch bump when a changeset contains Added or Breaking notes. Check, plan and apply report the fragment, package, declared bump and required minor bump before combining release requests.

## 0.1.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.1.1 - 2026-10-18

### Fixed

- Validate an in-progress merge against all incoming parents, including octopus merges, so releases already on main pass the commit hook while edits to released history still fail.

## 0.1.0 - 2026-10-18

### Added

- Plan and apply workspace releases from root changesets with explicit bumps, grouped release notes and transitive published dependents.
- Validate pending changesets and reproduce collected releases from manifests while protecting released history and later pending changes.
- Run repository release hooks as typed Effect functions through the CLI or the plan, apply and check Effect APIs.
