---
"@shivaedev/test-kits": patch
---

### Fixed

- `fakeGitHubApp` answers a successful installation token exchange with 201 Created, as GitHub does, instead of 200, so a client that requires 201 passes against the fake only when it would pass against GitHub.
