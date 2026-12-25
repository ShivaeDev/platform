---
"@shivaedev/test-kits": minor
---

### Breaking

- The Discord fake has no `denyGuild`, `outage`, `archiveThread` and `thread` any more. Use `denyChannel` for a refused channel, script a 503 on `discord.server` for an outage, seed an archived thread with `addThread({ archivedAt, … })`, and read a thread through the bot's own request.
- The GitHub fake has no `unsuspend` and no `tokenLifetime` option any more. Call `setTokenLifetime(duration)` in place of the option.
