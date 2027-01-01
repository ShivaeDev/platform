# Debt and hooks

The [README](https://github.com/ShivaeDev/platform/tree/main/packages/quality#start-with-old-debt) shows the two commands. This page is for a baseline that surprises you, and for a repository that has hooks already.

## What an entry says

```jsonl
{"path":"src/legacy/sync.ts","rule":"comments/no-jsdoc","count":3}
{"path":"src/server/db.ts","rule":"structure/max-lines","count":262}
```

`count` is how many findings the file may have. For a limit it is how far over the limit the file may be: `src/server/db.ts` may have 412 lines, because the limit is 150.

Entries for `packages/<package>/` stand in that package's own `quality-baseline.jsonl`, all others in the one at the root. A package without debt has no file.

When a file has more findings than its count, the report lists all of them, because Quality cannot know which one is new.

`prune` reads the files as they are on disk. If you commit only a part of a file, stash the rest first; otherwise the count may be lower than what the commit holds.

A Quality upgrade can make a limit stricter, and then every count of that rule is too low. Look at the findings before you write them again with `quality baseline write --rule <id>`.

## Merge two branches

Two branches that lower neighbouring lines conflict in Git. The merge driver solves this: a deleted entry stays deleted, and of two counts the lower one wins. Add it to `.gitattributes`:

```gitattributes
/quality-baseline.jsonl merge=quality-baseline
/packages/*/quality-baseline.jsonl merge=quality-baseline
```

`quality setup` tells Git how to run the driver. Every checkout runs it once, best in its setup script, because Git does not copy such settings when it clones.

## The pre-commit hook

`quality setup` installs the hook. It checks what you staged, not what is on disk. Your repository's own hook stays, and the command says how to call Quality from it. Global hooks keep running as well.

To remove the hook, delete `.git/hooks/pre-commit` and run `git config --local --unset core.hooksPath`.
