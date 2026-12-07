---
"@shivaedev/test-kits": minor
---

### Added

- `fakeGitHubApp` routes receive `scopeOf(request)`, which returns the permissions, repository names and repository IDs of the exchange that issued the request's installation token, or `undefined` when the request carries no live token.
