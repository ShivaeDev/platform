---
"@shivaedev/build": patch
---

### Fixed

- `pnpm dev > dev.log` in the app's folder no longer starts a server that ended, for example on a missing setting, again and again. A change to a `.log` file is not a save.
