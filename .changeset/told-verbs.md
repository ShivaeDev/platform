---
"@shivaedev/test-story": minor
---

### Added

- A failed story prints every call to a verb by its name and its arguments, such as `alice opens "my notes"`, so a kit no longer needs `story.tell` in each verb. A verb that tells its own line keeps that line instead. `story.lines` has these lines too.
