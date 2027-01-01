---
name: write-repo-docs
description: "Use this skill before you write, extend or review what a repository tells people and agents: a README, docs, CLAUDE.md, AGENTS.md, .claude/rules, a guide or a SKILL.md, and when you are tempted to leave a note for the next agent."
metadata:
  author: marvin-bitterlich
  user-invocable: "true"
---

# Writing docs and guidance for a repository

Guidance files are the highest-leverage text in a repo. Every line in the root file is read by every session, and every line in a folder file by every session that touches the folder, for as long as the file exists. A good line saves a mistake in hundreds of sessions. A bad line costs tokens in all of them and, once stale, causes the mistakes it was meant to prevent. Write these files more carefully than code.

## 1. Know what each surface costs

| Surface                                                     | When it loads                                                          | Cost                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Root `CLAUDE.md` (`AGENTS.md` is a symlink, or the reverse) | Every session, every request                                           | Paid by everyone, always                                         |
| `CLAUDE.md` in a folder                                     | When Claude reads a file under that folder; stays in context after     | Paid by everyone who enters the folder                           |
| `.claude/rules/*.md` with `paths:`                          | When Claude reads a file that matches a glob                           | Paid by everyone who touches those files                         |
| `.claude/rules/*.md` without `paths:`                       | Every session                                                          | Same as root; avoid                                              |
| `SKILL.md`                                                  | Description in every session; body only when invoked                   | Description paid by all, body by users                           |
| Guides, `ARCHITECTURE.md`, `README.md`, `docs/`             | Only when a loaded file points at it and the agent follows the pointer | Paid only by those who need it                                   |
| `@path` import in a guidance file                           | Expanded into the importing file                                       | Same as the importer; imports organise, they do not save context |

A topic most agents never need gets one pointer line in the root and lives in a guide. Nothing needs to announce what loads on its own: skills trigger from their descriptions, folder files load on entry, rules load by path. A list of them is pure cost. If a skill does not trigger, fix its description.

## 2. Decide whether the fact belongs in guidance at all

Run every candidate line through these tests, in order. The first failure removes it.

1. **Can an agent discover it by listing files, grepping or reading the code?** Then it belongs nowhere. Folder layouts, module inventories, "the entry point is X", what a function does: all out.
2. **Does a check, error message or type already teach it when it matters?** A lint rule or guard with a clear message reaches exactly the agent who needs it. Repeating it charges everyone else.
3. **Would removing it cause a mistake?** Name the mistake, or cut the line.
4. **Will it be true in six months without anyone editing this file?** Counts, sizes, "currently", one-off helper names, the state of a migration: all out. Point at folders and patterns, not files.
5. **Is it already said in something that loads with this file?** Say it once, in the place with the widest correct audience.
6. **Is it a review rule rather than a working rule?** It belongs in the repo's review skill or quality gates.
7. **Is it about a campaign, a cleanup, a PR or a fleet of sessions?** Guidance teaches the durable practice, not the process of the effort that found it.

What survives is one of four things: how to think about this area, how to behave in it, a fact that is genuinely hard to find, or the reason a command exists.

## 3. Pick the home

| The fact is                                                    | Home                                                                              |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Needed by every agent for ordinary work                        | Root `CLAUDE.md`, in as few words as possible                                     |
| Needed by every agent in one folder                            | That folder's `CLAUDE.md`                                                         |
| Needed by every agent touching one kind of file across folders | `.claude/rules/<topic>.md` with `paths:`                                          |
| Needed by the few agents doing one specialist task             | A skill with a sharp description, or a guide pointed at from the root in one line |
| Helpful design background, not required to work                | `ARCHITECTURE.md` or `docs/`                                                      |
| The human story, onboarding                                    | `README.md`                                                                       |
| A check a reviewer should make                                 | The review skill or quality gates                                                 |
| Discoverable, stale-prone or campaign-specific                 | Nowhere                                                                           |

Prefer the narrowest home that still reaches everyone who needs it.

## 4. Write it

**Voice.** Second person, present tense, a careful colleague explaining how we work here. Direct, not cute. No shouting: `IMPORTANT`, bold sentences and capitals do not make an instruction stick; a shorter file does.

**Say each thing once,** in the file and across the files that load together. One workflow paragraph, not a Workflow section, a Testing section and a Commands table that each restate lint, typecheck and PR.

**Explain why, not just what.** "Lint and typecheck must pass before a PR; tests run in CI" beats a table of eight scripts. Name the stable entry point (`pnpm ready`, `./script/test`), never the tool it wraps today.

**Point, do not copy.** Name the folder that holds the pattern or the one helper that proves it. Never paste source into guidance.

**Short sections with headings over walls of one-line bullets.** Bullets are for genuinely parallel items.

**No negative catalogues.** Lists of "don't do X" teach nothing an agent can act on. State how to think and behave. When you must forbid something, say what to do instead in the same sentence.

**Verify every fact against the tree while writing.** Every path exists (`git ls-files <path>`), every command exists (read its script or help, do not run it), every flag is real. One wrong path teaches agents to distrust the whole file.

**Length ceilings, not targets.** Root about 40 lines, folder `CLAUDE.md` about 60, a rule about 40, a guide about 80, counted as if wrapped at about 100 columns (paragraphs stay one line in the file). A file may go over when it has a good reason you can name; otherwise a file that needs more is two files with different audiences. A skill description is one or two sentences; a skill body is as long as it needs.

## 5. Shape of each file

**Root `CLAUDE.md`,** four short parts in this order:

1. Who you are and where you are: what the repo does, what we are trying to achieve, who works here, how to think, as one persona paragraph.
2. How to behave: the repo's stance, how to treat existing debt (follow the guidance over the surrounding bad pattern, leave touched code better), ratchets only go down.
3. The few commands everyone runs, with the reason each exists, in two or three sentences.
4. A pointer list for specialist topics, one line each: "if you need X, read Y".

Nothing about which skills or rules exist, nothing discoverable.

**Folder `CLAUDE.md`.** One sentence on what the folder is for and that the code carries its own structure. Then only the contracts: invariants, ordering constraints, the seam that must not be crossed, the reason a non-obvious design exists. A folder gets one only when it has contracts like these.

**Rule.** Frontmatter is the `paths:` list and nothing else. The body is the contract for that kind of file. Globs are as narrow as the audience.

**Guide.** A reference read on demand; it may hold tables and steps, but still passes section 2. Reached only by a one-line pointer.

**Skill.** The directory name is the command. The description says what it does and when to use it, in the words a user would say, in one or two sentences. The body is explicit and complete: steps, commands, checks, what done looks like. Use `disable-model-invocation: true` for a skill that runs only when a person asks.

**README.** What the thing is for, how to run it, and what its reader has to decide or would lose something by not knowing. It does not retell how the thing works inside, feature by feature: each such sentence is a second copy of the code, and nobody notices when it goes wrong. A reason that explains one odd place in the code is a comment there. When a change adds a feature, the README usually stays as it is.

**`AGENTS.md`.** At the repo root, one of `AGENTS.md` and `CLAUDE.md` is a symlink to the other; never write two root files.

## 6. Editing an existing guidance file

Treat any touch as the moment to leave the file smaller and truer.

1. Read the whole loaded set as an agent would receive it: root, matching rules, the folder file and its parents. Note every duplicate.
2. Run every existing line through section 2. Delete what fails; move background to `ARCHITECTURE.md` or `docs/`, review checks to the review skill.
3. Verify every remaining path, command and flag. Fix or delete what is wrong.
4. Only then add your line, in its home, said once.
5. If the file is over its ceiling, split it by audience. Never trim words until it fits: a file cut to fit reads as slogans and loses its reasoning.

## 7. Before you open the PR

- Every path, command and glob exists on the branch you ship.
- No line is discoverable, stale-prone, campaign-specific, or said in another file that loads with it.
- The loaded set is shorter than before, or you can name the mistake each added line prevents.
- No list of skills, rules or guidance files that load on their own.
- The PR description names the audience of each file touched and the mistake each change prevents. Every guidance change gets a human review.
