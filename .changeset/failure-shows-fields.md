---
"@shivaedev/create-app": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: `pageState(root)` from `@shivaedev/test-story/server/pageState.ts` gives a kit's `inspect` the text of a page, line by line, and what stands in its fields. A password shows only as `(hidden)`.
- `@shivaedev/create-app`: a failed screen story in a new app shows what stands in the fields of the page.

### Changed

- `@shivaedev/test-story`: a failed screen story tells each `settle()` with one line instead of two.

### Breaking

- `@shivaedev/create-app`: the screen kit of a generated resource calls `shows()` of the app's `appScreen`. An app made before this version adds it to what `openApp` returns in `src/test-support/appScreen.tsx`: `shows: () => ({ route: history.location.pathname, ...pageState(view.container) })`.
