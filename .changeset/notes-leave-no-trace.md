---
"@shivaedev/create-app": patch
---

### Changed

- The `AGENTS.md` of a new app says how files are named, before Quality refuses the first one.
- When the setup of a new app fails, the message also says to commit the app after the second try. `create-app update` needs that commit.

### Fixed

- `pnpm ready` passes after you remove the notes as the README of a new app describes. It failed because the README still named a file that it told you to delete.
