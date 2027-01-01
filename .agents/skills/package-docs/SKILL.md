---
name: package-docs
description: "Use this skill before you write or reshape a package's AGENTS.md, README.md or docs/ folder in this repo, and when you add a new package. It adds to write-repo-docs what a package here needs."
---

# Package docs

A README is a page that a person reads to get something done with the package. Good ones to copy from: [webhooks](../../../packages/webhooks/README.md) for a small package, [native](../../../packages/native/README.md) for a large one with pages in `docs/`.

| File                        | Reader                         | Holds                                                                                                                                                                  |
| --------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/<name>/README.md` | Somebody who uses the package  | What they want to do, in the order in which they meet it                                                                                                               |
| `packages/<name>/docs/*.md` | The few who need one long part | One subject each, such as a release or a wire format. `docs` stands in `files` of the `package.json`.                                                                  |
| `packages/<name>/AGENTS.md` | Somebody who changes it        | About a screen: what it is for, and what wins when two goals conflict. It does not send the reader to the README or the root file. `CLAUDE.md` beside it is a symlink. |

## Before you write

Look at how the apps use the package. What all of them do comes first, what one does goes to `docs/`, and what none does is usually left out. Then read the source, not the old README: its sentences are the ones that have gone wrong unnoticed.

## The README

1. **What it is for,** in two or three sentences, and the smallest example that is complete. No install command and no warning yet.
2. **One heading per job of the reader,** named by what they want: "Answer a button", "Find out why a message did not arrive". Under it the lines they copy, and then what they have to know to change them.
3. **How to test it,** and last how to install it.

Above about 8 KB, stop and ask what only a few readers need. Move that to `docs/` or leave it out. A package with many jobs may be longer, but no reader should have to pass a subject that is not theirs.

**Leave out what the reader gets elsewhere:** exports, options and fields (the editor shows them), what an error message says itself, how it works inside unless they decide something with it, and upgrade notes (the changelog has them).

**Say what they will see.** When an outcome depends on what they do, a small table shows it: "It returns" beside "The sender sees".

**A warning is usually a bug.** Before you write "do not" or "this does not", ask whether the package could do the right thing or make the wrong one impossible. If it could, report that or fix it. What is left are the few surprises that cost data, money or a night: put each in bold, beside the step it belongs to, with what happens and what to do.

The same fact before and after:

> Setup refuses a running major version other than 18 with `PostgresVersionMismatch` from `@shivaedev/local-postgres/server/PostgresVersionMismatch.ts`. The error carries `_tag: "PostgresVersionMismatch"`, `expectedVersion` and `observedVersion`. A running PostgreSQL 17 service is refused without losing its existing rows; upgrading it while preserving its data is your job.

> **An older or newer major version on that port is refused, never upgraded.** Your data stays as it is, and moving it to PostgreSQL 18 is up to you. Any 18.x is fine.

## Check it

- **Compile every example.** Copy them into a throwaway folder under `examples/starter/src`, where every package resolves, declare what the text leaves out, and run `pnpm exec tsc --noEmit` in `examples/starter`. Delete the folder afterwards.
- **Run what you claim about time, order or repetition,** such as how long retries last or what a second call does. Source that looks clear has misled us there.
- Search the repository for links to a heading before you rename it. Quality checks links, module paths and imports in the docs.
- Write no test only to back up a sentence. Ask first whether a reader needs the sentence.

## Form

- Keep each paragraph on one line in the source.
- Name packages without versions, in install commands too.
- npm shows the README without the repository around it. Link from it with `https://github.com/ShivaeDev/platform/...`, also to its own `docs/`, and use such URLs for images.
- Write what is true today. Plans and status live on the Work Board, and what changed lives in the changelog.
