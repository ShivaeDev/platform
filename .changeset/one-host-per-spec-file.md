---
"@shivaedev/skills": patch
"@shivaedev/test": minor
"@shivaedev/test-story": patch
---

### Breaking

- `@shivaedev/test`: `runVitest` no longer takes `tests`. Give the stories that should run on their own a fixture file and name it in `include`.

### Changed

- `@shivaedev/skills`: The story-testing skill says when the stories of a spec file share one host and one database.
- `@shivaedev/test-story`: The kit guide shows how a kit shares one host between the stories of a spec file.

### Fixed

- `@shivaedev/test-story`: `httpVisitor` keeps the `fetch` it had when it started, so a story can give its page the visitor's requests as the global `fetch`.
