---
"@shivaedev/contract": minor
"@shivaedev/native": minor
---

### Added

- `@shivaedev/contract`: `runningCommands` from `@shivaedev/contract/runningCommands.ts` is `true` while a command of any client on the page has no answer yet.
- `@shivaedev/native`: A page update waits while a command runs, so a restart no longer hides whether a change was saved.

### Breaking

- `@shivaedev/native`: When `pageUpdate` is `ready`, it says `waitsFor: "nothing" | "typing" | "saving"`. Show the restart button when `waitsFor` is `"nothing"`. `"typing"` means that a form holds unsaved text, and `"saving"` that a command has no answer yet.
