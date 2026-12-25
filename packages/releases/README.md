# @shivaedev/releases

Releases for a pnpm workspace from written change notes. Each change says what it is and how large, and this tool raises the versions, those of dependents included, writes the changelogs, and checks later that the release is what the notes asked for. Publishing stays with your repository.

## Write a change note

One file per change in `.changeset/`, with any name that ends in `.md`:

```markdown
---
"@acme/core": minor
"@acme/client": patch
---

### Added

- `@acme/core`: Keep a draft when its query refreshes.

### Fixed

- `@acme/client`: Show the kept draft after a refresh.
```

The headings are `### Added`, `### Changed`, `### Fixed`, `### Breaking` and `### Quality rules`. With one package in the file, a bullet needs no name in front.

Before 1.0, Added and Breaking need `minor`, and `major` is refused. Changed and Fixed may be `patch`.

**Write a Breaking entry as steps:** the old way, the new way, what to change. `releases apply` prints them all as one checklist, and it is what a person reads when they upgrade. Under Quality rules, name the rule, what it checks, and the command that records old findings.

## Release

```sh
releases plan
releases apply
```

`plan` shows the new versions and writes nothing; `--json` prints it for a program. `apply` raises the versions, writes the notes into each `CHANGELOG.md` and deletes the change notes that it used.

| A package that                                                        | gets                                                                      |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| a change note names                                                   | the largest bump that any note asks for                                   |
| depends on one of them, also as a peer                                | at least a patch                                                          |
| only collects others: its `exports` hold nothing but `./package.json` | a minor and a copy of the Breaking entries, when one of the others breaks |
| is private, or needs a released one for development only              | nothing                                                                   |

## Check it

```sh
releases check origin/main
```

Put this into CI. It accepts new change notes, and a release that is exactly what its notes produce, also after a squash merge. It refuses a version or a changelog that somebody changed by hand. CI has to fetch the whole history.

A release that stands in a pull request for a while meets new change notes on main. Write the full commit that it was made from into `.changeset/release-base`, and `check` leaves those notes for the next release. A note for a package that this release publishes still fails, because the package would ship that change without its note. Make the release again then.

## Rename or remove a package

Change the name in the manifest, keep the version and the changelog, and name both in a Breaking entry that starts with "Rename":

```markdown
---
"@acme/new-name": minor
---

### Breaking

- Rename `@acme/old-name` to `@acme/new-name`; change dependency declarations and imports to the new name.
```

To remove one, name a package that stays in the frontmatter, and in its Breaking entry the one that goes and what replaces it. No published package may still depend on it.

A new package starts at `0.0.0`.

## Change more files with the release

`.changeset/changesets.config.ts` holds Effects that run after the changelogs are written:

```ts
import { Effect, FileSystem } from "effect";
import { defineConfig } from "@shivaedev/releases/config.ts";

export default defineConfig({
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

When a hook fails, the versions are raised already. Restore the files before you run `apply` again.

## Use it from a program

`planRelease` from `planner.ts`, `applyRelease` from `applyRelease.ts`, `checkRepository` from `check.ts` and `collectMigrationNotes` from `collectMigrationNotes.ts` are the same steps as Effects. They need `NodeServices.layer` from `@effect/platform-node`.

## Install

```sh
pnpm add -D @shivaedev/releases effect @effect/platform-node @effect/platform-node-shared
```

The packages are in `packages/*` and `examples/*`.
