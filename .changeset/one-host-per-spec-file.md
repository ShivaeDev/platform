---
"@shivaedev/skills": patch
"@shivaedev/test": minor
"@shivaedev/test-story": patch
---

### Breaking

- `runVitest` of `@shivaedev/test` no longer takes `tests`. Give the stories that should run on their own a fixture file and name it in `include`.

### Changed

- The story-testing skill and the kit guide of `@shivaedev/test-story` say when the stories of a spec file share one host and one database, and how a kit does it.

### Fixed

- `httpVisitor` of `@shivaedev/test-story` keeps the `fetch` it had when it started, so a story can give its page the visitor's requests as the global `fetch`.
