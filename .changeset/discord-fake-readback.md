---
"@shivaedev/test-kits": minor
---

### Added

- `fakeDiscord()` reads its state back: `messagesIn(channelId)` answers a channel's messages oldest first, `rolesOf(guildId, userId)` a member's role ids and `thread(id)` a thread.
- `fakeDiscord().addMessage` takes a message's `id`, `sentAt`, `type` and `webhookId`, and `addThread` takes the thread's `ownerId`, which a thread reads back as `owner_id`. Message ids are snowflakes.
- `fakeDiscord().denyGuild(guildId)` answers 403 `Missing Access` (50001) on every route of a guild, its channels and its threads until lifted.

### Changed

- `fakeDiscord()` refuses an embed over Discord's limits with 400 `Invalid Form Body` (50035): title, description, fields, footer and author lengths, 25 fields, and 6000 characters over all embeds of a message. It also refuses an embed field without `name` or `value`, a footer without `text` and an author without `name`.

### Fixed

- `fakeDiscord()` keeps the ephemeral flag on a deferred interaction reply, and an edit can no longer change whether a reply is private.
