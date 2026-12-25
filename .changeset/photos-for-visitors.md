---
"@shivaedev/photos": minor
---

### Added

- `photoRoutes(maySee, { forEverybody })` shows a visitor the photos that `forEverybody` says yes to, such as those of a public page. Without it a visitor sees none, as before.

### Changed

- A visitor who asks for a photo that is not for everybody gets 404 instead of 401, the same answer as for one that does not exist.
