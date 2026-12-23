---
"@shivaedev/create-app": minor
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: `code/unused` reports an entry of a catalog in `pnpm-workspace.yaml` that no package references.

### Changed

- `@shivaedev/create-app`: The command writes only the catalog pins that the new app references.
- `@shivaedev/create-app`: `update` sets the pins of the `framework` catalog itself, so they no longer conflict: it raises each one to the release's version, keeps a newer one, adds the ones the starter starts to use and removes the ones that no manifest references.
