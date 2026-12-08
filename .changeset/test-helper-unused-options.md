---
"@shivaedev/test": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test`: `eventually` no longer takes `wait`. It pauses for `interval` on the active clock. Drop the option.
- `@shivaedev/test-kits`: `fakeOauthProvider` no longer takes `clientId`, `clientSecret` or `codeLifetime`. Read the client credentials from `provider.credentials`, and advance the story clock by one minute to expire a code.
