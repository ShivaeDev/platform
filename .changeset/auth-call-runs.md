---
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/identity`: each call of `accountClient` and every other `authCall`, such as a sign-in or a password change, counts in contract's `runningCommands` until the host answers or the person gives up, so Reload for a new version and the restart of an installed app wait for it. Delete a wrapper of your own that calls `commandRuns()` around it.
