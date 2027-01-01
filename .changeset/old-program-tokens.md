---
"@shivaedev/identity": patch
---

### Fixed

- `@shivaedev/identity`: The nightly removal of expired sessions also removes the expired tokens of connected programs. Before, every refresh left a row in `oauthRefreshToken` for good. Nobody has to connect a program again.
