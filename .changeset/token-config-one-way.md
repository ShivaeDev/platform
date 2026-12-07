---
"@shivaedev/discord": minor
"@shivaedev/github": minor
"@shivaedev/email": minor
---

### Breaking

- `@shivaedev/github`: Token services take their secret one way, a Layer built from an Effect `Config` with the package's default variable. An application whose variable has another name passes a different `Config`.
  - `GitHubToken.fromEnv` → `GitHubToken.layer()`. Another variable: `GitHubToken.layer(Config.option(Config.Redacted("NAME")))`. A fixed token: `GitHubToken.layer(Config.succeed(Option.some(token)))`, anonymous: `Config.succeed(Option.none())`.
  - `GitHubToken.fromEnvOrCli` → `GitHubToken.layerOrCli()`, which takes the same optional `Config`.
  - `githubApp(credentials)` → `githubApp(Config.succeed(credentials))`.
- `@shivaedev/email`: `resendMailerLayer({ apiKey })` → `resendMailerLayer(Config.succeed(apiKey))`. `resendMailerLayer()` still reads `RESEND_API_KEY`; another variable is `resendMailerLayer(Config.Redacted("NAME"))`.
- `@shivaedev/github`: `githubAppFromEnv`, added in this release, is now `githubApp()`, which reads the same variables by default.
- `@shivaedev/discord`: `DiscordToken.fromEnv`, added in this release, is now `DiscordToken.layer()`, which reads `DISCORD_TOKEN` by default; another variable is `DiscordToken.layer(Config.Redacted("NAME"))`. Provide a fixed token with `DiscordToken.layer(Config.succeed(token))` instead of `Layer.succeed(DiscordToken)(token)`.
