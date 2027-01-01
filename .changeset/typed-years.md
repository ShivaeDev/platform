---
"@shivaedev/identity": patch
---

### Fixed

- `@shivaedev/identity`: `Day` refuses a year before 1000. A date field makes the year 0026 out of a typed "26", and such a row was saved and then found by no month or week.
