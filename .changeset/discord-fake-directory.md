---
"@shivaedev/test-kits": minor
---

### Added

- The Discord fake's gateway READY carries the bot `user` (`fake.bot`, id `100`, username `story-bot`), which `GET /users/@me` also returns.
- The Discord fake seeds users, guilds, channels, roles, members and threads (`addUser`, `addGuild`, `addChannel`, `addRole`, `addMember`, `addThread`). It serves a channel, a guild with optional approximate counts, a guild's channels, roles, active threads, members (paged by `limit` and `after`) and one member, a channel's public archived threads (`before`, `limit`, `has_more`), users, the bot's guilds, DM channels through `POST /users/@me/channels`, and adding and removing a member's role. Unknown ids answer 404 with Discord's error code.
