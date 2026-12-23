---
"@shivaedev/quality": patch
---

### Changed

- `tests/story-engine` runs almost four times as fast: it asks the compiler only about names that a story reads like a service, such as `yield* Orders`. A service whose name starts with a small letter is not seen as one.
