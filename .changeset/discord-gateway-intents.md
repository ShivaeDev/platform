---
"@shivaedev/discord": minor
---

### Breaking

- `gateway.run` takes the intents as its first argument: `gateway.run(intents, handler)`. `DiscordConfig` holds only `apiUrl`, so a Layer that set the intents goes, and a test gives `{ apiUrl: discord.server.url }`.
- The gateway opens its own socket. Remove `webSocketLayer`, which is gone. A test still provides `GatewayTransport`, now a `Context.Reference`.

### Fixed

- `DiscordToken.layer` drops a space or a line break around the token, with which Discord refuses the bot.
