# Debt and hooks

The [README](../README.md#start-with-old-debt) shows the three commands. This page is for a baseline that surprises you, and for a repository that has hooks already.

## What an entry says

```jsonl
{"path":"src/legacy/sync.ts","rule":"comments/no-jsdoc","count":3}
{"path":"src/server/db.ts","rule":"structure/max-lines","count":262}
{"path":"src/sync.ts","rule":"effect/boundary","count":5,"deep":2}
```

- `count` is how many findings the file may have. For a limit it is how far over the limit the file may be: `src/server/db.ts` may have 412 lines, because the limit is 150.
- `deep` is how many of them only a full run finds. A lint on your machine then judges the other three exactly.
- `reason` is optional and yours. Commands that lower or move an entry keep it.

Entries for `packages/<package>/` stand in that package's own `quality-baseline.jsonl`, all others in the one at the root. A package without debt has no file.

When a file has more findings than its count, the report lists all of them, not only the new one. Quality cannot know which one is new.

`tighten` reads the files as they are on disk. If you commit only a part of a file, stash the rest first; otherwise the count may be lower than what the commit holds.

A Quality upgrade can make a limit stricter, and then every count of that rule is too low. Look at the findings before you write them again with `quality baseline write --rule <id>`.

## Merge two branches

Two branches that lower neighbouring lines conflict in Git. The merge driver solves this: a deleted entry stays deleted, and of two counts the lower one wins. Add it to `.gitattributes`:

```gitattributes
/quality-baseline.jsonl merge=quality-baseline
/packages/*/quality-baseline.jsonl merge=quality-baseline
```

Every checkout then runs this once, best in its setup script, because Git does not copy such settings when it clones:

```sh
quality baseline install-driver
```

## The pre-commit hook

`quality setup` and `quality hooks install` install the same hook. `setup` does nothing in a folder that has no `.git` of its own, so an app inside another repository can call it too.

The hook checks what you staged, not what is on disk. If you edited a file after staging it, the hook puts the staged content in its place for the check and then puts your version back. Before that it prints the command that restores your version, in case the hook is killed.

- **Your repository has a hook already.** Quality keeps it, and says how to call Quality from it. `quality hooks install --force` replaces it.
- **You have global hooks.** They keep running. Quality sets `core.hooksPath` for this repository only and passes every hook on to yours.
- **You are not sure that it runs.** `quality hooks status` says so, and exits with 1 when Git does not run it.

`quality hooks uninstall` removes only what Quality installed.
