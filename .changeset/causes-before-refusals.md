---
"@shivaedev/build": patch
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/build`: When a module does not compile, `generate` lists the compile errors first, and then what it could not read because of them.
- `@shivaedev/create-app`: `create-app resource` says what to do when `pnpm dev` is running and has made the table already.
