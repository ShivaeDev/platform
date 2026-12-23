---
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: The limits on sign-in attempts are always on, and `AUTH_RATE_LIMIT_ENABLED` is gone. Delete the line from `.env.example` and from each deployment. A test kit that signs in more often than the limits allow sets `rateLimit: { customRules: { "/**": false } }` in the Better Auth options that it mounts.

### Changed

- `@shivaedev/identity`: `advanced: { database: { validateSchema: true } }` in your auth options does nothing that a start does not do already. Delete it.
