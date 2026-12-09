---
"@shivaedev/test-kits": patch
---

### Fixed

- `fakeGitHubApp` and `githubAppCredentials()` now sign webhook deliveries with a random 43-character secret instead of the 14-character `"webhook-secret"`, so a receiver that refuses webhook secrets shorter than 20 characters verifies deliveries signed through `webhookSource`.
