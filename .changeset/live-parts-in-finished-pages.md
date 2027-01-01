---
"@shivaedev/build": minor
"@shivaedev/client": patch
---

### Added

- `@shivaedev/build`: A PNG at `public/share.png` is the picture that a chat shows for a link to your first page.

### Fixed

- `@shivaedev/client`: A page with `prerendered: true` may have live parts. A query in `asResult` and the session of `auth` stopped the build, and are an `Initial` in the finished page now.
