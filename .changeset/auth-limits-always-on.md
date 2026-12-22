---
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: The limits on sign-in attempts are always on, and `AUTH_RATE_LIMIT_ENABLED` is gone. Delete the line from `.env.example` and from each deployment. A test kit that signs in more often than the limits allow sets `rateLimit: { customRules: { "/**": false } }` in the Better Auth options that it mounts.

### Changed

- `@shivaedev/identity`: The server checks the auth tables at every start without being asked. Delete `advanced: { database: { validateSchema: true } }` from your auth options.
