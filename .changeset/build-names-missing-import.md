---
"@shivaedev/build": patch
---

### Changed

- `@shivaedev/build`: `generate` derives only the modules that changed after a new file appears, instead of reading every module's imports again.

### Fixed

- `@shivaedev/build`: `generate` refuses an operation whose payload, answer or error comes from an import that resolves to nothing and names the file and the import; it used to write a client that silently lacked those fields. The dev server generates by itself once the file exists.
