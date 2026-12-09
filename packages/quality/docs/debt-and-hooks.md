# Existing debt, exceptions and commit checks

The [README](../README.md) introduces the gate. This page explains how the baseline records debt, how exceptions are applied and how the pre-commit hook runs.

## Baseline

`quality baseline write` records every current finding, including findings in unchanged files after a policy upgrade. Repeat `--rule <id>` to record only named rules or rule families; unrelated entries stay unchanged. Writing is a deliberate step: commit checks and CI still reject findings the baseline does not cover.

After every write, the output asks you to fix every finding you can fix instead of recording it. It names the recorded rules and counts, marking rules absent from the previous baseline as new. For each recorded case of those new rules, judge whether the rule reads the code correctly. Report any misread to Platform with the file, lines and what Quality would need instead of leaving it as debt. Run `quality baseline tighten` after repairs.

```jsonl
{"path":"src/legacy/sync.ts","rule":"comments/no-jsdoc","count":3}
{"path":"src/server/db.ts","rule":"structure/max-lines","count":262}
```

The baseline is sharded: `packages/<package>/quality-baseline.jsonl` holds paths inside that package, and the root `quality-baseline.jsonl` holds all other paths. Packages without entries have no file. Each shard is JSON Lines with one entry per line: the violations of one rule in one file. `count` is how many violations the file may have. For a rule that counts occurrences, such as `comments/no-jsdoc`, that is the number of occurrences. For a rule with a limit, it is the amount over the limit: the entry above lets `src/server/db.ts` have 412 lines under a limit of 150. A rule with a deep half, such as `effect/boundary`, also records `deep`, how many of those violations its deep half reports, so a local lint that runs only the fast half can judge the rest: `{"path":"src/sync.ts","rule":"effect/boundary","count":5,"deep":2}` allows 3 fast-half violations. A new baseline is sorted by path and then rule. Later edits preserve unrelated lines, including their formatting and order, so the diff shows the entries that changed.

`quality lint` fails when a baselined file has more violations than its `count`; the report then lists all of that file's violations for the rule. A file at or below its entry passes. An entry that allows more than is left, including a file with no violations left, is listed as a note and does not fail, so fixing debt never breaks the build; `tighten` and `prune` lower it. An entry for an unknown rule fails until it is pruned.

- `quality baseline write` replaces the baseline with every current finding. With `--rule <id>`, only the named rules are replaced; repeat the option to select several rules.
- `quality baseline tighten` lowers and removes the entries of files changed since `HEAD`, and with `--staged`, of the files staged for the next commit. It carries the entry of a file that git sees as moved to the new path. Every other line stays byte for byte.
- `quality baseline prune` does the same for every entry. It carries the entries of files moved since the merge base (see `--against` under [Command line](../README.md#command-line)), and prunes without following moves outside a git work tree.

Neither `tighten` nor `prune` ever adds or raises an entry. They lower an entry to what its file has now, and remove it when that is 0. A split entry lowers its fast and deep shares separately; an entry without `deep` gains it when its file has no more violations than its count. A moved file's entry keeps the lower of its old count and what the file has now. A move is seen when both of its sides are tracked, as after `git mv`; git's rename detection decides what counts as a move.

Git merges shards through the driver described in the [README](../README.md#baseline-merges). `quality baseline install-driver` configures the current checkout; deletions win and retained counts take the minimum.

### Lowering counts

`quality lint` notes a baseline count that allows more than the file currently has; it does not fail. Lower entries in the commit that fixes them, so a later finding cannot reuse the freed count. Run these commands before committing:

```sh
quality baseline tighten --staged
git add -- '**/quality-baseline.jsonl' quality-baseline.jsonl
quality lint
```

`tighten` counts the files as they are on disk. When a commit stages only part of a file, stash the rest first (as lint-staged does), or the entry may be lowered below what the commit holds.

### Counts after a policy change

A count depends on the rule's limit, so a Quality policy change that adjusts a limit shifts every count of that rule. A looser limit leaves entries that allow more than is left: they pass, and `tighten` and `prune` lower them. A stricter limit can make an error-level rule's files fail `quality lint`, since each is now further over the limit. Inspect the findings under the new policy before recording retained debt again with `quality baseline write`. Commit the counts with the policy upgrade. Review the recorded cases using the guidance printed after the write.

## Exceptions

Permanent exceptions live in `quality.config.ts`'s `exceptions`, as the [README](../README.md#configuration-limits) shows. One entry names `files`, `rules` and one `reason`; it can cover both Quality and Biome rules on the same file. Paths are explicit, relative to the config folder. A Quality exception can add `subject` to cover only that finding's subject. Rules that refuse exceptions still refuse them. Quality exceptions apply before the baseline and must cover a current finding; unknown rules, refused rules and stale entries fail the gate. Biome declarations permit individual lint rules and assist actions on explicit files, without a subject. A Biome declaration naming a missing file fails too.

Quality merges its Biome settings into a generated config under `node_modules/.cache/quality/biome`, preserving the repository's settings, preset and plugins. `quality fix` and the pre-commit hook turn each declared rule off for its files there. `quality lint` leaves the declared rules on, sets their findings in the declared files aside and fails on a declaration that matched none, so one Biome run both checks the code and judges the exceptions. Keep `biome.json` free of consumer exception settings; a manual weakening is still reported. Direct editor or Biome commands use the checked-in config; run Quality to apply its exceptions.

For a generated directory exclusion, use `rules: ["biome/files/includes"]` and `files: ["**", "!**/test-support/generated"]`. Each negative pattern names a concrete directory: it may start with `**/` and use `*` for an intermediate directory, as in `!**/test-support/*/generated`; file patterns, nested `**` and wildcard suffixes are rejected.

A package that ships its own Biome preset declares the weakenings the preset makes in a `declarations.json` beside the preset file, as an array of `{ rule, includes, reason }` entries, so a repository that extends it adds nothing for them. Quality's own preset ships its reasons this way.

## Pre-commit hook

`quality hooks install` installs a git pre-commit hook that runs `quality hooks pre-commit` before every commit. A repository opts in by running the command, usually from the setup script each checkout runs once. Running it again is safe.

The hook lists the staged files under the config's folder and runs Biome's lint and format checks on them with Quality's merged Biome settings. It runs neither the full lint, which waits for the heavy-process lock, nor any `package.json` script, so a commit takes seconds on a developer's machine and in a Claude Code cloud session alike. CI runs the full gate on every change, and the repository's `ready` script runs it before a pull request. Biome reads files from disk and reports no diagnostics for content piped to its standard input, so a file edited again after staging has its staged content written in place for the check and its working copy put back afterwards, with its symlink, file mode or deletion. Before writing, the hook stores each working copy in git's object database and prints the commands that get it back, such as `git cat-file blob <id> > src/value.ts && chmod 644 src/value.ts`, so a hook that is killed mid-check loses nothing. A copy that cannot be put back fails the commit, and the hook names it with its command after putting back the others. The hook does not change or stage debt records.

When Biome reports a finding, the hook blocks the commit and ends with what to do next:

```text
quality: pre-commit failed: Biome on the staged files.
help: fix what the output above reports, then commit again; `quality hooks pre-commit` repeats these checks without committing.
```

`hooks install` sets repository-local `core.hooksPath` and prints that path. Without a global hooks path, it uses the common git directory's `hooks` folder. With a global `core.hooksPath`, it uses `hooks/quality`, whose forwarding hooks preserve every Git hook in the global directory, including hooks added later, with its arguments, stdin and exit status. It never changes global or system git configuration. At commit time, Quality's pre-commit shim reads global `core.hooksPath` and runs its executable `pre-commit` hook from the committing worktree's root, before Quality's checks. Relative global paths resolve from that root; a global path pointing to Quality's own hook is not chained. A re-entry marker prevents a global hook that chains `.git/hooks/pre-commit` from running Quality recursively. Quality still runs when the global hook fails, and either failure blocks the commit. Installation reports whether there is an executable global pre-commit hook to chain.

`quality hooks status` reports whether git's effective hooks path runs an executable Quality pre-commit hook, and exits 1 with an installation hint when it does not. It also reports global chaining when Quality is active. A local hooks path that runs Quality but hides other global hooks fails status with a `quality hooks install` repair hint; reinstalling replaces that layout with forwarding hooks.

A pre-commit hook that quality did not write is kept: `hooks install` warns, says how to call quality from it, and exits 0 without setting the hooks path. `--force` replaces it. `quality hooks uninstall` removes quality's hook and keeps any other. It removes Quality's forwarding hooks. It removes the repository-local hooks path only when that setting still points to one of Quality's hooks directories, letting global hooks take effect again.
