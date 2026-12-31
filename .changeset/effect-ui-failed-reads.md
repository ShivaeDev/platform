---
"@shivaedev/client": minor
---

### Added

- `@shivaedev/client`: `queryView` draws what a contract's queries answer, and says so with Retry when they cannot be read. As a page it opens once they have answered, and the page before it stays until then. A read that fails while its answer is on the screen becomes a notice. `failure` and `loading` on `sessionApp` replace how both look, and `Opening` tells the shell that a page is on its way.

### Fixed

- `@shivaedev/client`: An app on Effect UI opens after a slow start. When the browser was busy while it started, the page stayed empty.
