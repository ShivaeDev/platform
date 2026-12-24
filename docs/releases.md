# Package changes and releases

A consumer-visible change adds one `.changeset/<short-name>.md` per PR, naming each affected package and its explicit bump. Choose a descriptive short name unique to the PR. Internal refactors, tests, tooling and docs need no changeset. `CHANGELOG.md` holds released versions only.

```markdown
---
"@shivaedev/react": minor
---

### Added

- Keep an editor's draft when its query refreshes.
```

Use minor for Added or Breaking behavior while a package is pre-1.0, and patch for Changed or Fixed only. Write Markdown bullets under `### Added`, `### Changed`, `### Fixed` or `### Breaking`. One file can name several packages and contain several entries and sections. Describe behavior a consumer would look for, within the tests that prove it. Do not change package versions or changelogs outside a release PR.

When frontmatter names several packages, attribute every bullet to exactly one of them with a backticked package name and a colon. The attribution is removed from the rendered notes; each package receives only its own bullets, including their indented continuations. Single-package changesets can keep plain bullets.

```markdown
---
"@shivaedev/releases": minor
"@shivaedev/react": patch
---

### Added

- `@shivaedev/releases`: Collect each package's attributed release notes.

### Fixed

- `@shivaedev/react`: Keep the editor draft during refresh.
```

`pnpm changelog:check` rejects unattributed bullets and names the changeset file. A pull request that releases nothing may edit or delete a pending changeset, such as to withdraw a change before it ships. A release PR keeps the changesets that it does not release unchanged. Released history remains unchanged.

## Add a package

npm accepts the first version of a new name only from a maintainer with two-factor authentication, so a release that contains a package whose name is unclaimed fails. Until the name is claimed, the new package has `"private": true` in its manifest, stays at `0.0.0` and has no changeset: the planner refuses a changeset that names a private package, publishing skips it, and Quality's `manifests/platform-shell` keeps it out of `@shivaedev/platform`.

After a maintainer has claimed the name on npm with a `0.0.0` placeholder and added this repository's `publish.yml` as its trusted publisher, one pull request starts publishing. It removes `private` and any README sentence that says the package is not on npm, adds a runtime package to `packages/platform/package.json` and, at `0.0.0`, to `examples/starter/published-versions.json`, and adds a changeset that names the package as `minor` with an `### Added` entry. The next release publishes it.

## Rename or remove packages

To rename a package, change its manifest name and add a changeset naming the new package with its bump. Under `### Breaking`, name the old package and explain the dependency and import changes consumers need:

```markdown
---
"@shivaedev/new-name": minor
---

### Breaking

- Rename `@shivaedev/old-name` to `@shivaedev/new-name`; change dependency declarations and imports to the new name.
```

A declared rename may also move the package folder. Keep the existing version and move its `CHANGELOG.md` with its released history unchanged. The check follows the `Rename` entry to the previous package even when its folder changes. The release plan advances the new name and leaves the old npm name alone; it does not publish or deprecate it. Release collection prepends notes without changing the old entries.

To remove a package, name a remaining package and its bump in the changeset frontmatter. Add a `### Breaking` entry naming the removed package and explaining its replacement or migration steps. Do not put the removed name in frontmatter. The check rejects an undeclared disappearance and explains how to declare it; removed packages do not enter the release plan. Keep declarations pending until the release consumes them normally.

## Release packages

The release PR (`release/next`) collects the pending release plan. To release, press **Approve and run** on the PR, then add it to the merge queue. The approved run only reports `verify`, within seconds; the queue runs the full CI, once, on the commit that is published. The workflow uses only `GITHUB_TOKEN`; the wait for a maintainer's approval is intentional.

Enable **Allow GitHub Actions to create pull requests** in Settings → Actions → General → Workflow permissions. After each push to main, the workflow regenerates an unapproved branch from current main. Repeated runs without new main commits leave the branch and its waiting CI run alone. It opens a missing PR and closes it when nothing is pending.

Approving the release CI freezes the release while it still passes release validation against current main. Before holding a branch in the merge queue, or one whose latest pull-request CI run on the current head is queued, running or successful, the workflow checks a temporary merge with main. A merge conflict or failed release validation regenerates the same PR from current main, including its pending changesets; the new head needs **Approve and run** again. This includes later dependency changes that would require different package versions. A valid release stays frozen after unrelated main commits or later changesets for packages it does not release, which stay pending for the next release PR. A later changeset that names a package the release publishes fails release validation, because that package would ship the change without its note, so the release PR regenerates to include it. After the release merges or closes, its CI fails or is cancelled, or it leaves the merge queue after that CI started, the next maintainer run can regenerate the branch. Waiting for approval does not hold a release. GitHub removes the release PR from the queue when its `merge_group` run fails, so leaving the queue covers that run as well as a removal by hand. A later changeset that the generated app needs breaks a frozen release this way: the merge-queue run fails Packed starter, or the create-app packed consumer, on code that only that changeset releases. The queue removes the release, and the next push to main regenerates `release/next` from current main, including that changeset, for a new **Approve and run**. Reading CI runs uses `GITHUB_TOKEN` with `actions: read`.

The release PR records its base revision in `.changeset/release-base`. The merge-queue and publishing checks then accept pending changesets only when they are present, unchanged, on the checked main revision, or when a non-release commit in the same push or merge group adds them on the mainline and they are unchanged at its head. They remain in `.changeset` for the next release. A release still cannot rewrite a pending changeset or its collected notes. Commit the recorded base with the generated release files so this boundary survives a squash merge.

After each push to main, publishing compares workspace package versions at the revisions before and after the push. A version increase selects that public package at its new version, including when the push batches a release merge with other commits. This decision uses only Git data, with no GitHub PR lookup or npm query. It relies on `changelog:check` enforcing version changes through release PRs. A push without version increases publishes nothing, even when npm is missing a workspace version.

Publishing validates and builds the pushed main commit. It does not check packed consumers again, because the merge queue tests the exact commit that becomes main and nobody can push past the queue. It publishes exactly the public workspace packages whose versions increased in the push, six at a time, and `@shivaedev/create-app` and `@shivaedev/platform` once everything else is on npm, so nobody installs an entry point whose pieces are missing. When npm refuses a package, the others of its group still go up and the job fails with the name of each refused one. Run the failed job again to finish the release: versions already on npm are skipped, and a GitHub release that exists is left alone. Older missing versions outside the push diff are left alone. The GitHub release notes cover every version the push raised, taken from their existing changelog sections without changing released history or bumping versions again. GitHub release notes and tags target the published main commit. A GitHub release starts with the migration checklist: every Breaking entry once, under the package that owns it, and then the quality rule entries; a dependency shell's repeated Breaking bullets stay in its own section only. Each published package's changelog section follows. GitHub refuses a release body over 125,000 characters, so when the notes would pass that size, the largest package sections are replaced, one at a time, by a link to that package's `CHANGELOG.md` at the release tag until the body fits. The migration checklist is never shortened.

Publishing uses npm trusted publishing from main only. The workflow preserves GitHub's original OIDC environment, including `GITHUB_SHA`, so provenance verification matches the workflow identity and published commit. The release PR workflow has no npm credential or OIDC permission.

The Platform release-PR planner compares each public package’s dependencies, optional dependencies and peers with the manifest of its current version on npm. Catalog references resolve to the workspace’s exact pins, including named catalogs, and workspace references resolve to the current workspace versions, as `pnpm pack` writes them. Packages with drift receive a generated patch changeset unless the plan already releases them. This lets Renovate merge catalog updates of any exact peer or dependency, such as Effect, Vitest or Better Auth, without handwritten changesets. Private packages and development-only requirements do not enter this comparison. Workspace versions not yet on npm wait for the publish workflow; other registry errors fail planning. `pnpm releases plan` does not run this comparison; the release PR workflow does.

When released packages change starter pins, the automation derives a patch changeset for `@shivaedev/create-app` before applying the plan so generated apps receive those versions. Release validation reconstructs the canonical framework-version and starter-pin inputs; all other consumed inputs must be changesets deleted since the base. Framework comparison reads immutable npm versions and needs registry access during release planning and validation of version changes. Ordinary pending-changeset checks do not query npm. Altering generated notes fails validation.

Packed starter is the single pre-merge generated-app check. It runs in the merge queue, where every change must pass it; pull requests skip it. It runs `check:published --archives .ci/packages` with the packed create-app command and installs each pinned package as the next release would publish it; the packed consumer check of the create-app bin chooses the same way. A pinned package comes from the PR’s archive when the release planner, run on the checked commit's pending changesets, releases it: a changeset names it, it depends on a package the plan releases, or its packed dependencies, optional dependencies or peers differ from its published manifest. It also comes from the archive when its version is not on npm. Every other pinned package comes from npm, so a package the next release leaves alone still exposes published type and peer mismatches that workspace sources can hide. The check logs each pinned package's source and the changeset, released dependency or declaration change behind it.

Pending changesets choose archives only while the packed create-app version is already on npm. The merge group of a release PR carries a create-app version npm does not have yet, and the changesets still pending there wait for a later release, so that commit takes archives only for unreleased versions and declaration changes. An approved release therefore cannot publish a create-app that relies on a changeset the release leaves out. A pull request queued behind a release, or run after a release merged and before publishing put its packages on npm, is in the same position: its own changeset selects nothing, so its packed checks fail if its starter change needs that changeset, and pass when run again after publishing. The check does not prove that the create-app on npm today works, or that the published versions of planned packages work with the current starter. There is no post-publish starter workflow.

The repository uses the workspace `@shivaedev/releases` package. To inspect or prepare a release locally:

1. Run `pnpm releases plan` (or `pnpm releases plan --json`) and review the requested bumps and automatic dependent releases.
2. Use the automated release PR when starter pins change; it derives the `@shivaedev/create-app` patch automatically.
3. Run `pnpm releases apply` from the repository root. It bumps versions, collects changelogs and deletes consumed changesets. The repository config hook aligns existing starter pins in `examples/starter/published-versions.json`. It also runs the skills sync for the starter, so `examples/starter/.agents/skills` and its manifest match the `@shivaedev/skills` version the release produces.
4. Review and commit all generated files. Run focused tests with `pnpm --filter <package> test <paths>` and the root `pnpm ready` fast static gate (Biome lint and format checks, repository rules, the changelog check and typechecking), then open the pull request. The merge queue runs the full test suite, builds and package archive checks.

Published workspace dependents receive at least a patch transitively, including optional dependencies and peers. A dependency shell, a public package whose `exports` hold only `./package.json` such as `@shivaedev/platform`, receives a minor instead when a package it depends on releases a `### Breaking` entry, and its notes repeat those Breaking bullets under its own `### Breaking`, each naming its package. Private packages and development-only dependents do not receive automatic releases. Workspace wildcard declarations stay intact; exact, caret and tilde workspace references advance with the release. After a squash merge, the version diff, deleted changesets and changelogs still show the release plan and collected inputs. Existing changelog history stays unchanged.

`pnpm changelog:check [base-ref]` validates pending changesets and the release diff. It uses `CHANGELOG_BASE_REF` when set; otherwise the package defaults to `origin/main`, falling back to local `main`. Fetch full history or pass a known base if neither exists. It rejects package-local `packages/*/changes/*.md` fragments with a message pointing to `.changeset/`, direct changelog edits without a version bump, altered release inputs, retained consumed changesets, missing dependent releases and edits to released history. `pnpm lint` runs this check; the commit hook runs only Biome and the comment rules on the staged files. PR CI uses the checked PR base, the merge queue uses its base revision, and publishing checks merged main against the revision before the push before shipping versions not yet on npm.

The check also requires starter pins to match the current workspace versions and include each pinned package's published framework dependencies, and it names every difference between the starter and the workspace at once. Align the dependency releases and starter pins; the automated release PR derives the `@shivaedev/create-app` patch when those pins change.

The check runs the skills check for the starter against `packages/skills`: the manifest in `examples/starter/.agents/skills` records the current `@shivaedev/skills` version, lists the skills the starter selects, and each copy is as synced. Between releases, run `pnpm skills:sync` in `examples/starter` to repair it.

Hooks run after collection. If a hook fails, review or restore the generated release diff before retrying. See the [releases package](../packages/releases/README.md) for its input format, plan and validation rules.
