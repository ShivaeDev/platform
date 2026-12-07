---
"@shivaedev/identity": minor
"@shivaedev/admin": minor
---

### Added

- `@shivaedev/identity`: `DeleteUsers` (`users.delete`) in `@shivaedev/identity/roles.ts`, and `UserDirectory.deleteUser(userId)`, which needs `AccountDeletion`. Under the same transaction lock as `assignRole` it refuses to delete the final holder of `AssignRoles` with `LastRoleAssigner`, fails with `NotFound` for a missing user, and otherwise erases the person in one transaction exactly as their own account deletion does: hand-over, owned rows, auth rows, then the user, role and session announcements after commit.
- `@shivaedev/admin`: the Users page's `admin.users.delete({ userId })` command requires `DeleteUsers`, refuses a caller's own id with `Forbidden`, and logs `User deleted` with actor id, target id and timestamp. `UsersView` shows a Delete button on every row but the viewer's own to callers with `DeleteUsers`, confirms in the page, and shows the reason for `LastRoleAssigner`, `Forbidden` and `NotFound`. `admin.users.list` also returns `canDeleteUsers` and `viewerId`. `deleteUser(input)` from `@shivaedev/admin/server/users.ts` runs the same check on the server.

### Changed

- `@shivaedev/identity`: account self-deletion runs through the same erasure as `UserDirectory.deleteUser` and now also announces the person's `roleKeys` item after commit.

### Breaking

- `@shivaedev/admin`: the `Users` module requires identity's `AccountDeletion`. Provide `accountDeletion(AppAuth)` from `@shivaedev/identity/server/better-auth/accountDeletion.ts` in the users registration's `services`; a host whose `Account` registration already provides it needs nothing more. `UsersView` takes a required `deleteUser` prop: pass the page's bound command, `deleteUser={users.delete}`.
- `@shivaedev/identity`: the `AccountDeletion` port gains `erase(user)`, and `UserDirectory` gains `deleteUser`. Another implementation of either port adds them.
