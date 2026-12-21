---
"@shivaedev/test-kits": minor
"@shivaedev/build": patch
---

### Added

- `@shivaedev/test-kits`: `fakeDiscord()` models Discord's refusals. `denyChannel(id)` and `denyMemberList(guildId)` answer 403 `Missing Access` (50001) to a channel, thread or member list until lifted; `refuseDirectMessages(userId)` answers 403 (50007) to a direct message until lifted; opening a DM with a recipient that is not a snowflake answers 400 (50035); `archiveThread(id, archivedAt)` archives a thread, after which an edit there answers 400 (50083), a delete still works and a new message unarchives it; `outage()` answers 503 on every REST route until lifted; and `acceptToken(token)` accepts another bot token.

### Changed

- `@shivaedev/test-kits`: `discord/replies.ts` no longer exports `botRequest`, and `botRoute(directory, route)` takes the fake's directory first, whose accepted tokens it checks. A fake route of your own passes the directory: `botRoute(directory, { path, reply })`.

### Fixed

- `@shivaedev/build`: `generate` refuses a rejection class declared in an operation's own file, naming the operation, whether `run` or its read policy fails with it, the class and its tag, and the file, and asks to move the class to a module the operation imports. The generated file imports each rejection from its file, so the browser would otherwise import server code.
