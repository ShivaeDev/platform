---
"@shivaedev/sql": patch
---

### Fixed

- Changing only some columns with `update(…, { columns: […] })` or `updateVoid` now also writes what the model generates for every update, such as the `updatedAt` of `Model.DateTimeUpdateFromDate`. Lines that passed the current time by hand can go; a value named in `columns` is still kept.
