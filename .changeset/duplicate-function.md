---
"@shivaedev/quality": minor
---

### Added

- `code/duplicate-function` reports a function of about four lines or more that another file of the same package already holds, also when its own parameters and variables have other names. The message names the other place. Migrations keep their copies.
