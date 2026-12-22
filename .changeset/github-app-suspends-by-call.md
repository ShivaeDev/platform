---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: `fakeGitHubApp` no longer takes `suspended`. Call `app.suspend(installationId)` on the fake it returns.
