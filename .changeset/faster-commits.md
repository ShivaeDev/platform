---
"@shivaedev/quality": patch
---

### Changed

- A commit waits a fraction of the time for the pre-commit hook. The hook leaves the Biome rules that need its project scanner, such as `noFloatingPromises`, to a full lint, as `quality lint` without `--full` already does, and no longer starts Node twice.
- Commands that read no rules (`ci`, `hooks status`, `baseline merge` and `--help`) start without loading them, and every command keeps its compiled code between runs.
