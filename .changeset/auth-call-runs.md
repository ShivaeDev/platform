---
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/identity`: a call through `authCall`, such as a sign-in or a password change, counts in contract's `runningCommands` until the host answers or the person gives up, so an update of an installed app's page waits for it. Delete a wrapper of your own that calls `commandRuns()` around it.
