---
"@shivaedev/discord": minor
---

### Added

- `request` opens a `Discord.request` span around `DiscordRest.request`, and each gateway socket session opens a `Discord.gatewayConnection` span under `DiscordGateway.run`.
