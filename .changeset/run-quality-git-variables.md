---
"@shivaedev/quality": patch
---

### Fixed

- `runQualityWith` from `testing/adapters/cli.ts` now hands the git variables it is given, such as `GIT_CONFIG_GLOBAL`, to the git commands Quality runs, as a spawned `quality` would. Before, Quality's own configuration saw them but its git children kept the isolated values, so an in-process `quality hooks install` could not find a story's global hooks path.
