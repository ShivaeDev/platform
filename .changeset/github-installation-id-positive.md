---
"@shivaedev/github": patch
---

### Fixed

- `@shivaedev/github`: `githubAppFromEnv` refuses a `GITHUB_APP_INSTALLATION_ID` of zero or below as not configured before any request. Before, it exchanged tokens for an installation that cannot exist.
