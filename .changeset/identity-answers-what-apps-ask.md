---
"@shivaedev/identity": minor
---

### Breaking

- The `capture` command of `identity.accountPreferences` is gone. `betterAuthMount` with `accountPreferences: true` stores a browser's time zone and locale at sign-in; a story that called `capture` calls `set`. `set` also replaces what is already saved, so drop a `capture` that came second.
- `/api/auth` no longer answers `list-sessions`, `revoke-session`, `revoke-sessions`, `revoke-other-sessions` and `update-session`. The Sessions page of the admin area lists and ends sessions.

### Fixed

- When one person changes their time zone, only their own open pages read the account preferences again.
