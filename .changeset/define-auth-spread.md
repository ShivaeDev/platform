---
"@shivaedev/identity": minor
---

### Breaking

- `defineAuth` returns its options without a `secret` key, so spreading `AppAuth.options` into new options for `betterAuthMount` types the mounted Better Auth instance from those options instead of `Auth<never>`. Delete any `const { secret: _secret, ...options } = AppAuth.options` strip and spread `AppAuth.options` directly.
