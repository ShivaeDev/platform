---
"@shivaedev/access": minor
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/access`: `@shivaedev/access/requirePermission.ts` is removed; enforcing a grant during a request belongs to `@shivaedev/identity`. Replace `yield* requirePermission(yield* SessionUser, permission)` with `yield* requirePermission(permission)` from `@shivaedev/identity/server/requirePermission.ts`, which reads `SessionUser` from the environment and fails with the same `Forbidden`.
- `@shivaedev/access`: a role set's `hasPermission(role, permission)` is replaced by `grants(role)`, which returns the grants the role declares. Replace `Access.hasPermission(role, permission)` with `hasPermission(Access.grants(role), permission)`, using `hasPermission` from `@shivaedev/access/permission.ts`.
- `@shivaedev/access`: a role set's `requireAccess(user, permission, ownerId)` is removed, because it judged the role's declared grants instead of the session's resolved ones. Replace `yield* Access.requireAccess({ id, role }, permission, ownerId)` with `yield* requireAccess(permission, ownerId)` from `@shivaedev/identity/server/requireAccess.ts`, which reads `SessionUser` and no longer needs `Access.resolve(user.role)` first. `Access.canAccess(user, permission, ownerId)` stays as the boolean check.
- `@shivaedev/identity`: `hasPermission(user, permission)` is removed from identity. Replace it with `hasPermission(user.permissions, permission)` from `@shivaedev/access/permission.ts`, the one rule that permission middleware, `requirePermission` and the role set use.
- `@shivaedev/identity`: `@shivaedev/identity/permission.ts` is renamed to `@shivaedev/identity/permissionMiddleware.ts`; change the import path of `permissionMiddleware`.
- `@shivaedev/identity`: `RoleTables["roles"]` now picks `grants` and `Role` from the access policy instead of `hasPermission` and `Role`. A hand-built value passes the role set itself, or supplies `grants(role)`.

### Added

- `@shivaedev/identity`: `requirePermission(permission)` from `@shivaedev/identity/server/requirePermission.ts` checks the session user's grants inside a handler. Permission middleware and `permissionRoute` run this same check before the handler, and the middleware runs it again at every stream recheck.
- `@shivaedev/identity`: `requireAccess(permission, ownerId)` from `@shivaedev/identity/server/requireAccess.ts` enforces record ownership for the session user through `requirePermission`: the `own` grant for the owner, its `any` override for anyone else.
