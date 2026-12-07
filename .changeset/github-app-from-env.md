---
"@shivaedev/github": minor
---

### Added

- `@shivaedev/github`: `githubAppFromEnv` builds the `githubApp` Layer from `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (redacted) and an optional `GITHUB_APP_INSTALLATION_ID` through Effect Config. A missing App ID or key, or a non-integer installation ID, fails the Layer with `Config.ConfigError` before any request.
