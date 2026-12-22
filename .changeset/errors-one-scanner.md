---
"@shivaedev/errors": patch
---

### Changed

- `@shivaedev/errors`: The value after a secret name in a text is found by one rule, so `"user.password": Cannot encode` now loses the word after the colon, and a token is masked wherever its prefix stands. The name of a script before a colon, as `token.ts:1:2` in a stack frame, stays readable.
