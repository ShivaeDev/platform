---
"@shivaedev/client": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/react`: The types of the `failures` option moved from `client/failures.ts` to `@shivaedev/client/failureChoices.ts`, where Effect UI reads them too.

### Added

- `@shivaedev/client`: Notices tell what a command did or why it failed, with Undo and Retry. They stay when the page goes, and so does the command.
