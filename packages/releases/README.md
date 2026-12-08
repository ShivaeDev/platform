# @shivaedev/releases

Turn explicit change notes into a reproducible workspace release. See every version bump, include published dependents, and check the collected notes against their original inputs after a squash merge.

## One plan for the release

Authors record the packages and bumps they intend. The release tool carries that intent through versions and grouped changelogs.

```markdown
---

"@acme/core": minor
"@acme/client": minor
---

### Added

- `@acme/core`: Keep a draft when its query refreshes.
- `@acme/client`: Show the retained draft after refresh.
```

```text
@acme/client: 0.4.0 -> 0.5.0 (minor)
@acme/core: 0.2.3 -> 0.3.0 (minor)
```

## Use changesets

Put changes in one repository-root `.changeset/` directory, with a unique `.md` filename per change. Frontmatter is a YAML 1.2 mapping from package names to explicit `patch`, `minor` or `major` bumps, read with Effect's YAML parser: block or flow mappings with quoted or bare scalars and comments. Each package appears once, and a YAML syntax error names the parser's reason. One file can name several packages. Under the frontmatter, write Markdown list entries beneath `### Added`, `### Changed`, `### Fixed`, `### Breaking` or `### Quality rules`. When several packages are named, prefix every bullet with a backticked package name and a colon, for example ``- `@acme/core`: Keep a draft.``. Each bullet belongs to exactly one package in frontmatter; the prefix is removed from collected notes. Single-package changesets can keep plain bullets. Indented continuation lines belong to the preceding entry. `README.md` is reserved for directory instructions.

The planner validates each named package's bump against its own attributed entries in each fragment before combining requests. Before 1.0, Added or Breaking entries require at least `minor`; Changed or Fixed entries alone allow `patch`. An insufficient bump fails with the fragment name, package, declared bump and required bump, even when another fragment requests a larger bump for the same package.

The planner takes the highest requested bump for each package. Every published workspace dependent receives at least a patch, transitively, through dependencies, optional dependencies and peers. Private and development-only dependents do not receive an automatic release. A dependency shell, a public package whose `exports` hold only `./package.json`, receives at least a minor when a package it depends on releases a `### Breaking` entry, and a patch otherwise; every other dependent keeps the patch. A `major` bump on a `0.x` version fails with the fragment name: use `minor` for breaking changes before 1.0. Package versions must be stable `major.minor.patch` versions.

### Migration notes

Write each Breaking entry as the consumer’s old API → new API and its migration steps. Declare every new or stricter quality rule under `### Quality rules`, with its rule id, what it checks, and how an app records or fixes its findings. For existing debt, name the command `quality baseline write --rule <id>`; describe the repair as well. These entries stay in package changelogs.

`apply` prints one migration checklist before the version summary: all Breaking entries grouped by package, then quality rule entries once, each attributed to its owning package. A release without either prints one line saying there are no breaking changes or new or stricter quality rules. `collectMigrationNotes(plan)` and `collectReleaseNotes(plan)` from `@shivaedev/releases/releaseNotes.ts` produce the checklist and full release notes for PR bodies and release publishing. They use the source entries without rewriting their migration instructions.

### Rename or remove a package

For a rename, change the manifest's name and declare the new name with its bump in changeset frontmatter. Add a `### Breaking` entry naming the old package and telling consumers how to migrate:

```markdown
---

## "@acme/new-name": minor

### Breaking

- Rename `@acme/old-name` to `@acme/new-name`; change dependency declarations and imports to the new name.
```

A declared rename may also move the package folder. Keep the existing version and move its `CHANGELOG.md` with its released history unchanged. The check follows the `Rename` entry to the previous package even when its folder changes. The release advances that version under the new name and prepends its notes without rewriting old entries. The plan releases the new name only; it does not publish or deprecate the old name.

For a removal, name a remaining package and its bump in frontmatter, and add a `### Breaking` entry naming the removed package and its replacement or migration steps. The removed name belongs in the note, never in frontmatter. Removed packages are excluded from release planning. Remove or replace every remaining published package's dependency, optional dependency or peer on that name. Planning, applying and diff checking use the base manifests to reject removed targets with registry version ranges as well as missing `workspace:` targets. The failure names the dependent and removed package. Development-only dependencies and private dependents do not block removal. A package disappearing without its removal declaration fails the diff check with instructions for adding it. Declarations may be pending or consumed by the release; consumed inputs must already exist at the base, just like other release inputs.

### Configure the repository

By default, package directories are `packages/*` and `examples/*`. Override them in `.changeset/changesets.config.ts` with relative directory paths or `parent/*` patterns. Hooks receive the release plan and run after collection. They are Effect functions with filesystem access and typed `ReleaseError` or platform failures.

```ts
import { Effect, FileSystem } from "effect";
import { defineConfig } from "@shivaedev/releases/config.ts";

export default defineConfig({
	packages: ["packages/*"],
	hooks: [
		({ root, plan }) =>
			Effect.gen(function* () {
				const fs = yield* FileSystem.FileSystem;
				const versions = Object.fromEntries(plan.releases.map((release) => [release.name, release.to]));
				yield* fs.writeFileString(`${root}/published-versions.json`, JSON.stringify(versions));
			}),
	],
});
```

### Continue a moved package's version line

When a package already has published versions from another repository, declare its latest published stable version in `versionFloors`:

```ts
import { defineConfig } from "@shivaedev/releases/config.ts";

export default defineConfig({
	versionFloors: {
		"@acme/core": "0.47.9",
	},
});
```

For each requested or dependent release, the planner applies its bump to the higher of the manifest version and its floor. A manifest at `0.44.2` with floor `0.47.9` and a minor changeset releases `0.48.0`. Lower or equal floors leave the normal bump unchanged. A floor alone does not request a release. Floors use stable `major.minor.patch` versions, just like manifests. `apply` writes the planned version and `check` validates it through the same planner; hand-edited versions still fail. Planning uses the configured floors without querying npm.

### Plan, apply and check

```sh
releases plan
releases plan --json
releases apply
releases check origin/main
```

`plan --json` prints the typed `ReleasePlan`: the exact changeset filenames and text, plus each release's name, directory, previous version, next version and bump. A dependency shell's release also lists `breakingDependencies`, the dependencies whose Breaking entries raised it to a minor. The default output is a human summary. Planning does not write files. Unknown CLI arguments are rejected with usage text.

`apply` computes the current plan, bumps `package.json` versions, prepends changelog entries dated in UTC, deletes consumed files and runs hooks in order. Changelog sections use Added, Changed, Fixed, Breaking, Quality rules order, with changesets sorted by filename. Dependents without their own entries list each moved direct workspace dependency once with its old and new version, across dependencies, optional dependencies and peers. Packages with their own changeset entries keep those notes. A dependency shell's notes also repeat each Breaking bullet of those dependencies under its own `### Breaking`, prefixed with the dependency's backticked name, so an application that depends on the shell alone reads its migration steps there. Workspace wildcard dependency declarations remain intact; exact, caret and tilde references to released workspace packages advance to their next versions. Other range forms require an explicit supported declaration before applying. An empty plan writes nothing.

`plan`, `apply` and `check` read the Git base at `origin/main`, falling back to `main` when the remote ref cannot be resolved. Run them in a Git repository with common history. `check [base-ref]` can select a different base and checks pending files and the diff from the merge base with `HEAD`. A resolved base without common history fails instead of checking a different base. Fetch history or pass a known base when neither exists. Validation derives the plan from the base packages and changesets deleted since the base, and compares the complete generated changelogs, including released history. A diff that releases nothing may edit or delete pending changesets: a deleted one is withdrawn and never reaches a release. A release may consume pending changesets, and those it leaves pending may only gain attribution without changes to frontmatter or bullet wording. It rejects retained consumed files, missing dependents, incorrect versions and changelog edits without a bump. All new release headings must use the same valid UTC `YYYY-MM-DD` date. A release with pending changesets fails, naming the files and their introducing commits and asking to let the release PR regenerate. Repositories freezing releases can record the full base commit SHA in `.changeset/release-base` alongside the release diff. Pending files absent at that revision are allowed only when present, unchanged, at the checked main revision, or when a first-parent commit after it that does not change `.changeset/release-base` adds them and they are unchanged at `HEAD`, as when one push or merge group carries a release and other merged work; they stay pending for the next release, including after a squash merge. Such a changeset may not name a package the release publishes: that package would ship its change without its note, so the check fails, naming the file, and the release PR regenerates to include it. The recorded revision must be an ancestor of the checked main revision. Original release inputs and notes still undergo the same validation. Non-release changes can add pending changesets normally.

A new package starts at `0.0.0`; when its first release adds the package in the same diff, the check computes its bump from that placeholder. Its consumed changeset must already exist at the base.

Hook failures are returned through Effect; collection has already written its files at that point. Review or restore the release diff before retrying after a hook failure.

### Effect API

Import `planRelease(root, config?)` and `summarizePlan(plan)` from `@shivaedev/releases/planner.ts`, `applyRelease(root, config?)` from `/applyRelease.ts`, and `checkRepository(root, config?, baseRef?)` from `/check.ts`. Provide `FileSystem.FileSystem` to filesystem operations and `ChildProcessSpawner.ChildProcessSpawner` from `effect/process` to planning, applying, history reads and repository checks. `NodeServices.layer` from `@effect/platform-node` supplies both for Node applications. `/model.ts` defines the plan schemas and types; `/error.ts` defines `ReleaseError`. `computePlan` from `/planner.ts`, `collectChangelog` from `/collectChangelog.ts`, `decodePackage` from `/workspace.ts`, and `planDiff` and `validateDiff` from `/check.ts` return Effects. `collectChangelog` accepts an optional fifth argument with the package's published dependency names to include their old and new versions from the plan in dependency-only notes; without those names it retains the generic dependency note. Yield them inside your application’s Effect program; invalid inputs fail with `ReleaseError`. Git commands that exit unsuccessfully fail with `GitError`; platform failures retain their platform tags. Errors preserve their original failure in a non-enumerable `cause`. The CLI loads `.changeset/changesets.config.ts`; callers of the Effect API pass config directly.

`parseChangeset({ name, text })` from `@shivaedev/releases/parser.ts` and `parseBody(name, body)` from `/sections.ts` return synchronous Effect `Result` values. Use Result combinators for pure parsing, or `Effect.fromResult` before yielding in an Effect program. Parse failures retain their `ReleaseError` and non-enumerable cause.

Install with `pnpm add -D @shivaedev/releases effect @effect/platform-node @effect/platform-node-shared`. Node.js 24 or later runs the CLI and TypeScript config. Publishing remains the repository's job.

For Git-free snapshot planning, call `computePlan(packages, sources, previousPackages?, config?)`. Pass the base packages as the third argument so removed dependencies are checked regardless of their version range; without them, only missing `workspace:` targets can be identified. Pass `versionFloors` in the fourth argument to use floors. `planDiff(before, after, config?)` and `validateDiff(before, after, config?)` accept the same config when composing diff checks.

Repositories composing their own diff validation can call `checkReleaseCoverage(root, plan, pending, baseRef?)` from `/checkReleaseCoverage.ts` after validating their release plan. It checks remaining pending changesets against the recorded release base and checked main revision, using Git history to name uncovered inputs. Provide `FileSystem.FileSystem` and `ChildProcessSpawner.ChildProcessSpawner`; the optional reference uses the same default as `checkRepository`.
