---
"@shivaedev/admin": patch
"@shivaedev/identity": patch
---

### Changed

- `@shivaedev/identity`: In an app where no role grants `AssignRoles`, `UserDirectory.deleteUser` refuses to delete the last person who holds `DeleteUsers`, with `LastRoleAssigner`. Delete your own check for this.
- `@shivaedev/admin`: When the last such person cannot be deleted, the Users page says "The last user who can manage users cannot be deleted. Give another user the same role first."
