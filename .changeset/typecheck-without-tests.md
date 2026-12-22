---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: `tests/story-specs` reports a `.typecheck` file that wraps its checks in `it`, `test` or `describe`. Vitest never runs these files, so the wrapper does nothing. Write the statements at the top level of the file.
