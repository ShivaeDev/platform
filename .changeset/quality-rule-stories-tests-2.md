---
"@shivaedev/quality": minor
---

### Breaking

- `boundaries/imported-change-keys` reports `reactivity.invalidate(["orders"])` and the other announcements by the names of the calls, also where the dependencies are not installed. Import the owner's collection declaration and use its keys.

### Changed

- `boundaries/auth-sql` reports triggers and other statements on Better Auth tables that it missed before.
- The story, SQL and HTTP status rules recognize code by the names that Effect, Vitest and Node give it, such as `Exit.isFailure`, `expect` and `createServer`. They no longer follow renamed imports, element access such as `error["status"]`, reversed comparisons such as `404 === error.status`, SQL that is joined from several strings, or a `node:https` server.
