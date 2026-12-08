---
"@shivaedev/github": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/github`: `githubApp()` decodes `GITHUB_APP_ID` as a positive integer, so text, zero or a negative value fails building the Layer with `Config.ConfigError` naming the variable, before any request. The App ID in `githubApp(config)` and `AppCredentials` is now a number: pass `appId: 123456` instead of `appId: "123456"`.
- `@shivaedev/test-kits`: `githubAppCredentials().appId` is a number, matching `AppCredentials`. `github/adapters/credentials.ts` no longer exports `signedByApp(appId, jwt)`; call `signedByApp(jwt)` on the object `githubAppCredentials()` returns instead.

### Added

- `@shivaedev/github`: `GitHubApp.appId()` returns the configured App ID, so an application passes it to `upsertStickyComment`, `findLatestCheckRun` and `upsertCheckRun` without reading `GITHUB_APP_ID` itself.
