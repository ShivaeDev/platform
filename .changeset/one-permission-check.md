---
"@shivaedev/identity": minor
---

### Breaking

- `requireAccess` and `@shivaedev/identity/server/requireAccess.ts` are gone. Call `requirePermission(record.ownerId === user.id ? UseTools : UseTools.any)` with the user of `SessionUser`.

### Fixed

- A failed role seed, a failed sign-in check and a defect of a remote call reach the log with their own cause. The host redacts it once, where it writes the line.
