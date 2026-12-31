---
"@shivaedev/platform": minor
"@shivaedev/create-app": patch
---

### Added

- `@shivaedev/platform`: The guides that say which package does which job, and how to build a feature, come with the package. They are in `node_modules/@shivaedev/platform/docs` and fit the installed versions. They stood in `docs/framework` of the repository before, so change your links to `packages/platform/docs`.

### Changed

- `@shivaedev/create-app`: The `CLAUDE.md` of an app sends agents to the documentation in `node_modules`, names the commands for an update and for a new module, and says that a list without its owner shows everybody's rows.
