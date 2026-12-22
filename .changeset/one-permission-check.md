---
"@shivaedev/identity": minor
---

### Breaking

- `requireAccess` and `@shivaedev/identity/server/requireAccess.ts` are gone. Call `requirePermission(record.ownerId === user.id ? UseTools : UseTools.any)` with the user of `SessionUser`.

### Changed

- A failed role seed and a failed sign-in check are logged with their cause as it is, and the host masks it where it writes the line, as it does for every line. A server that mounts auth without the platform host masks its own log.
