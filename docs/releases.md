# Package changes and releases

## Describe a change

A change that consumers would notice adds one `.changeset/<short-name>.md` to its pull request. It names each affected package with its bump: minor for Added or Breaking, patch for Changed or Fixed only.

```markdown
---
"@shivaedev/client": minor
---

### Added

- Keep an editor's draft when its query refreshes.
```

The other headings are `### Changed`, `### Fixed`, `### Breaking` and `### Quality rules`. Say what a consumer would look for; a Breaking entry says how to migrate. When a file names several packages, each bullet starts with the one it belongs to, and that package's changelog gets it without the name:

```markdown
---
"@shivaedev/releases": minor
"@shivaedev/client": patch
---

### Added

- `@shivaedev/releases`: Collect each package's attributed release notes.

### Fixed

- `@shivaedev/client`: Keep the editor draft during refresh.
```

Versions and `CHANGELOG.md` files change in release pull requests only. You may edit or delete a changeset that has not been released. `pnpm lint` checks all of this through `pnpm changelog:check`.

Some changesets write themselves. When a package's published dependencies or peers differ from what npm has, such as after an Effect update, the release gives it a patch. It does the same for a package whose code changed without a changeset, because the other packages of the release are built against that code. `@shivaedev/create-app` gets one when the versions that a new app starts with move. `@shivaedev/platform` repeats the Breaking entries of the packages it brings and gets a minor for them.

## Add a package

npm lets only a maintainer with two-factor authentication publish the first version of a new name, so a release that contains an unclaimed name fails. Until then the package has `"private": true` and version `0.0.0`, and no changeset names it.

Once a maintainer has claimed the name with a `0.0.0` placeholder and made this repository's `publish.yml` its trusted publisher, one pull request starts publishing it:

- Remove `private`, and any sentence in its README that says it is not on npm.
- Add a runtime package to `packages/platform/package.json`, and at `0.0.0` to `examples/starter/published-versions.json`.
- Add a changeset that names it as `minor` with an `### Added` entry.

## Rename or remove a package

For a rename, change the name in the manifest and leave its version and changelog as they are. The folder may move too. The changeset names the new package, and its Breaking entry starts with "Rename" and names both:

```markdown
---
"@shivaedev/new-name": minor
---

### Breaking

- Rename `@shivaedev/old-name` to `@shivaedev/new-name`; change dependency declarations and imports to the new name.
```

For a removal, the changeset names a package that stays, and a Breaking entry says which one is gone and what to use instead. Nothing is deprecated on npm by itself.

## Release packages

The pull request from `release/next` always holds what main has and npm does not. Press **Approve and run** on it, then add it to the merge queue. The approved run only reports `verify`; the queue runs everything on the commit that is published.

- **Before the approval,** each push to main writes the pull request anew.
- **After the approval,** it stays as it is while it still fits main, and later changesets wait for the next release. When it no longer fits, for example because a later changeset names a package it releases, it is written anew and needs the approval again. The same happens after it failed in the queue.

After the merge, `publish.yml` publishes every package whose version the push raised, `create-app` and `platform` last. When npm refuses one, the others still go up and the job names it. Run the failed job again: it skips what is on npm already.

The wait for a maintainer is intended: the workflow has only `GITHUB_TOKEN`, and CI on what that token pushes starts with an approval. It needs **Allow GitHub Actions to create pull requests** in Settings → Actions → General.

## Which versions a new app is tested with

The Packed starter jobs in the merge queue make an app the way a stranger would. A package comes from this commit when the next release would publish it, and from npm otherwise, so they also catch a change that needs a release and has no changeset. The log says where each one came from and why.

**A pull request behind a release in the queue can fail here through no fault of its own:** while the release is not on npm yet, the changesets it left out select nothing. Queue it again once `publish.yml` is done.

## Prepare a release by hand

`pnpm releases plan` shows what would be released, and `pnpm releases apply` writes it: versions, changelogs, the starter's versions and its copies of the skills. When a check says that the starter differs from the workspace, align the lines it names, and run `pnpm skills:sync` in `examples/starter` for its skills. The [releases package](../packages/releases/README.md) has the rules behind both.
