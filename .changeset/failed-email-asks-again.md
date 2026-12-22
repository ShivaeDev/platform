---
"@shivaedev/identity": minor
"@shivaedev/rate-limit": minor
---

### Fixed

- `@shivaedev/identity`: A person whose auth email could not be sent can ask for it again at once. Until now the failed try counted as sent, so the next request within the window was accepted and sent nothing.
- `@shivaedev/identity`: The sweep of expired sessions uses the session table and column names of your auth declaration.

### Added

- `@shivaedev/rate-limit`: `Store.forget(key)` drops the calls counted for a key.

### Breaking

- `@shivaedev/identity`: `sweepExpiredSessions` takes the auth declaration. Write `sweepExpiredSessions(AppAuth)`.
- `@shivaedev/identity`: `accountSubject` is gone. Use `delegatedSubject` and answer in its service who may act for whom.
- `@shivaedev/rate-limit`: A store of your own needs a `forget(key)` beside `consume`.
