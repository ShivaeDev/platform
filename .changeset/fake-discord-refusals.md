---
"@shivaedev/test-kits": minor
"@shivaedev/build": patch
---

### Added

- `@shivaedev/test-kits`: `fakeDiscord()` models Discord's refusals. `denyChannel(id)` and `denyMemberList(guildId)` answer 403 `Missing Access` (50001) to a channel, thread or member list until lifted; `refuseDirectMessages(userId)` answers 403 (50007) to a direct message; opening a DM with a recipient that is not a snowflake answers 400 (50035); `archiveThread(id, archivedAt)` archives a thread; `outage()` answers 503 on every REST route until lifted; and `acceptToken(token)` accepts another bot token.

### Fixed

- `@shivaedev/build`: `generate` refuses a rejection class declared in an operation's own file, naming the operation, the class and the file, and asks to move the class to a module the operation imports. The generated file imports each rejection from its file, so the browser would otherwise import server code.
