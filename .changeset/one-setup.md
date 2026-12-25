---
"@shivaedev/quality": minor
---

### Breaking

- `quality setup` is the only command that prepares a checkout: it installs the pre-commit hook and the merge driver for `quality-baseline.jsonl`, for a repository whose config is in its root. Replace `quality hooks install` and `quality baseline install-driver` with one `quality setup`. `quality hooks status`, `quality hooks uninstall` and `--force` are gone: delete a hook that `quality setup` keeps, and run it again to replace it.

### Changed

- When Biome does not settle after five rounds, `quality fix` says which Biome command names the files instead of listing the changed ranges.
