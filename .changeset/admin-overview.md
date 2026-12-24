---
"@shivaedev/admin": minor
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/admin`: The admin area starts with an Overview for everybody with the new `ReadUsage` permission (`usage.read`): how many people came today, in 7 and in 30 days, how many are new, a chart by day, what they use most and least, who uses most, the numbers the app counts itself, the latest errors and the jobs that failed. Give `ReadUsage` from `@shivaedev/admin/permissions.ts` to the roles that may see it.
- `@shivaedev/admin`: Each person has a page at `/admin/users/<id>` with what they use by day and by feature, never with content.
- `@shivaedev/identity`: `UserDirectory` has `user(id)` and `signUpsSince(time)`.

### Breaking

- `@shivaedev/admin`: The Users page is called People, and choosing a role and deleting an account moved from the list to the person's page. The address stays. If you show the list your way, `UsersPage` now has a `detail` screen too: pass `{ component, detail: { component } }` to `adminScreen`. `UsersList` no longer holds `canChangeRoles`, `canDeleteUsers`, `roles` and `viewerId`; the new query `person` answers what the viewer may do.
- `@shivaedev/identity`: An own implementation of `UserDirectory` needs the two new methods.
- `@shivaedev/admin`: An app whose own permission is named `usage.read` replaces it with `ReadUsage`.
