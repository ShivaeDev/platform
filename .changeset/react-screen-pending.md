---
"@shivaedev/react": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/react`: `screenPending` moved to `@shivaedev/test-story/client/screenPending.ts`. Import it from there; it is called as before.

### Added

- `@shivaedev/test-story`: `screenPending({ router })` tells a story kit whether the screen still waits for something.
