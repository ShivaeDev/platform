---
"@shivaedev/contract": patch
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: a story fails when Effect's default logger prints `Unhandled error in atom finalizer` while it runs or while its scope closes, and the failure shows the first logged error. Effect logs that line and carries on, so these stories passed before. Migration: fix the atom whose finalizer fails, most often one that reads an atom after its registry was disposed; the errors that `@shivaedev/contract`'s queries logged are fixed in this release.

### Fixed

- `@shivaedev/contract`: live and automatic queries no longer read an atom from a disposed registry while the registry tears them down, so disposing a registry, such as at the end of a session or a story, no longer logs `Unhandled error in atom finalizer` with `Cannot access Atom …: registry is disposed`.
