---
"@shivaedev/quality": minor
---

### Breaking

- `quality baseline tighten` is gone, and so is its `--staged`. Run `quality baseline prune`, which lowers the entries of every file.

### Changed

- A baseline entry holds a path, a rule and a count. The `deep` share that some entries carry is ignored, and the next `quality baseline prune` that changes the file drops it. A lint on your machine takes such an entry as an upper bound; the full run in CI judges it exactly, as before.
