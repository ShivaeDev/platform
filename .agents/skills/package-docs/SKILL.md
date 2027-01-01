---
name: package-docs
description: "Use this skill before you write or reshape a package's AGENTS.md, README.md or docs/ folder in this repo, and when you add a new package. It adds to write-repo-docs what a package here needs."
---

# Package docs

Read `write-repo-docs` first; this is what a package here adds to it. Good ones to copy from: [webhooks](../../../packages/webhooks/README.md) for a small package, [server](../../../packages/server/README.md) for a large one with pages in `docs/`.

| File                        | Reader                        | Holds                                                                                                                                                  |
| --------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/<name>/README.md` | An agent that builds an app   | What the app wants to do, in the order in which it comes up. Usually below 1,500 words.                                                                |
| `packages/<name>/docs/*.md` | The few who need one job more | One subject each, with one line in the README that leads there. `docs` stands in `files` of the `package.json`.                                        |
| `packages/<name>/AGENTS.md` | Whoever changes the package   | What it is for, and what wins when two goals conflict. It does not send the reader to the README or the root file. `CLAUDE.md` beside it is a symlink. |

The reader of a README has the package's source, its types, the compiler and the lint. So ask for each sentence which mistake they make, or what they never find, without it. Lists of options and exports, how it works inside, and what the compiler says anyway fail that question. Look how the apps use the package: what all of them do comes first, what one does goes to `docs/`, and what none does is left out.

## The README

1. **What it is for,** in two or three sentences, and the smallest example that is complete.
2. **One heading per job,** named by what somebody wants: "Answer a button", "Find out why a message did not arrive". Under it the lines they copy, and then what they have to decide.
3. **How to test it.** An app from create-app has every package that Platform brings, so only the others say how to install them.

**Show the one way.** Write for an app from create-app on Railway. No page and no sentence says how to do without a part, or how to bring another one. Where the package allows that, take it out of the package.

**A warning is usually a bug.** Before you write "do not" or "this does not", ask whether the package could do the right thing or make the wrong one impossible. If it could, fix or report that. What is left are the few surprises that cost data, money or a night: put each in bold, beside the step it belongs to, with what happens and what to do.

## Check it

- **Read the source, not the old text.** The sentences there are the ones that have gone wrong unnoticed.
- **Compile every new example.** Copy it into a throwaway folder under `examples/starter/src`, where every package resolves, declare what the text leaves out, and run `pnpm exec tsc --noEmit` in `examples/starter`.
- **Run what you claim about time, order or repetition,** such as how long retries last or what a second call does. Source that looks clear has misled us there.

## Form

- npm shows the README without the repository around it, and an app has it in `node_modules`. Link with `https://github.com/ShivaeDev/platform/...`, also to the package's own `docs/`.
- Name packages without versions.
- A table is for short cells. The formatter fills every row up to the longest one, so write a list when one cell holds sentences.
- Keep each paragraph on one line in the source.
