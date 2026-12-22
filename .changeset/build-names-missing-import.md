---
"@shivaedev/build": patch
---

### Changed

- `@shivaedev/build`: `generate` derives only the modules that changed after a new file appears, instead of reading every module's imports again.

### Fixed

- `@shivaedev/build`: `generate` refuses a module when one of its files imports something that resolves to nothing, and names the file and the import; it used to write a client that silently lacked the fields that came from there. The dev server generates by itself once the file exists.
