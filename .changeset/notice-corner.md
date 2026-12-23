---
"@shivaedev/react": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/react`: `NoticeHost` takes `className`, for the one element that holds every notice.
- `@shivaedev/test-story`: `screenDriver` finds a notice outside its `root`, in a live region at the end of `body`, as it finds an open dialog.

### Breaking

- `@shivaedev/react`: `NoticeHost` shows all notices in one element at the end of the page and no longer below its children, so a notice from inside an open sheet stands above it and notices do not cover each other. Give that element its place with `className`, and delete a portal, a fixed column or a position of a single card of your own. A test that reads notices with `view.container.querySelector(…)` reads them from `document` instead; `screenDriver` finds their buttons by itself.
