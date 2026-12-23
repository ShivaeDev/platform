---
"@shivaedev/access": minor
---

### Breaking

- `canAccess` of a role set is gone, with the types `User` and `OwnPermission`. Compare the owner in the handler, as in `requirePermission(note.authorId === user.id ? ReadNotes : ReadNotes.any)`, or ask `hasPermission` the same way where a screen decides.
