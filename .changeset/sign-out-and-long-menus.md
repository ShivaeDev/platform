---
"@shivaedev/client": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/client`: Signing out leads to the sign-in page also in an app whose routes redirect `/` to another page. Until now the page stayed empty.
- `@shivaedev/kit`: A menu from the left that is longer than the screen can be scrolled.
