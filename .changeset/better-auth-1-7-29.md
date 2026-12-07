---
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
"@shivaedev/platform": minor
"@shivaedev/server": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/identity`: The `better-auth` and `@better-auth/oauth-provider` peers move from 1.7.23 to 1.7.29. Install both at 1.7.29. Better Auth 1.7.29 no longer runs `update.after` database hooks when the update matched no row, so an application's `session.update.after` hook given to `betterAuthMount` does not run for a session refresh that loses its row to a sign-out elsewhere; a hook that guarded against a `null` row can drop the guard. A `verification.create.before` or `verification.update.before` hook that returns `false` now stops Better Auth from sending the code or link.
- `@shivaedev/mcp`: The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.
- `@shivaedev/platform`: The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`, and `@better-auth/oauth-provider@1.7.29` where the application uses it.
- `@shivaedev/server`: The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.
- `@shivaedev/test-kits`: The `better-auth` peer moves from 1.7.23 to 1.7.29. Install `better-auth@1.7.29`.
