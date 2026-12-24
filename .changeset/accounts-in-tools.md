---
"@shivaedev/identity": patch
"@shivaedev/mcp": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/mcp`: A tool can use `SessionUserWithProviderAccounts`, so an access check that asks for a person's GitHub account works in tools as it does on your pages.
- `@shivaedev/test-kits`: `aiClient` accepts a person with `providerAccounts`.

### Changed

- `@shivaedev/identity`: `resolveGrant` of `OauthGrants` returns the person with `providerAccounts`, which are read when somebody asks for them.
