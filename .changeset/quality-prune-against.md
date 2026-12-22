---
"@shivaedev/quality": minor
---

### Breaking

- `quality baseline prune` no longer accepts `--against`. It follows moved files from the merge base with `origin/HEAD`, or with `origin/main` where the clone has no `origin/HEAD`. If your default branch has another name, run `git remote set-head origin --auto` once in the checkout and delete the option.

### Changed

- When `baseline prune` cannot follow moved files, its warning names the one Git command that repairs the checkout.
- The baseline merge driver no longer deletes old `.merge_file_*` files that an interrupted merge left in the repository. Delete such files by hand.
