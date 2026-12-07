---
"@shivaedev/discord": minor
---

### Added

- `@shivaedev/discord`: `DiscordToken.fromEnv` reads the bot token from `DISCORD_TOKEN` through Effect Config as a redacted value. A missing or empty variable fails the Layer with `Config.ConfigError` before any request is sent.
