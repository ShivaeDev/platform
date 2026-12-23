---
"@shivaedev/build": patch
---

### Fixed

- `pnpm dev` applies a migration that is saved while the generator still works on another file. It restarted the server on the new code and left the migration out until the next save.
