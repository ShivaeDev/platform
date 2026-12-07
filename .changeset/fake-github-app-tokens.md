---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: `fakeGitHubApp` returns `revoke(installationId)`, which revokes every installation token issued so far, so routes guarded by `installationToken` answer 401 for them and the real client exchanges a new token.
- `@shivaedev/test-kits`: `fakeGitHubApp` returns `setTokenLifetime(duration)`, which changes the lifetime of installation tokens minted after the call, so a story can change it after the fake is acquired.

### Fixed

- `@shivaedev/test-kits`: The `installationToken` guard of `fakeGitHubApp` now answers 401 for an installation token past its `expires_at`, as GitHub does, instead of admitting it.
