---
"@shivaedev/releases": minor
---

### Added

- `applyRelease(root, config?, date?)` takes the date for its new changelog headings, so a tool that regenerates a standing release can keep the date that release already carries.

### Changed

- `releases plan`, `apply` and `check` read the base revision with one Git process instead of one for each manifest and changelog. In Platform, with 49 packages, `releases plan` takes 1.4 instead of 3.2 seconds.
- A release that edits a changeset it leaves pending fails with "Release leaves pending changesets outside its notes".
