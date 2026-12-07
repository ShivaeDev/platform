---
"@shivaedev/test-kits": minor
---

### Added

- `fakeGitHubApp` accepts `installations` and `suspended`: a token exchange for an installation it does not know fails with GitHub's 404 `Not Found` body, and one for a suspended installation fails with 403 `This installation has been suspended`. `suspend(installationId)` and `unsuspend(installationId)` change suspension during a story.
- `fakeGitHubApp` accepts `tokenLifetime` (an Effect duration, default one hour) for the `expires_at` of issued installation tokens.
- `state.tokenRequests` records each token exchange's installation, outcome and requested `permissions`, `repositories` and `repositoryIds`.
