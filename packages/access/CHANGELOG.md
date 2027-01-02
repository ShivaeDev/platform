# Changelog

## 0.11.3 - 2027-01-02

### Changed

- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.

## 0.11.2 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.

## 0.11.1 - 2027-01-01

### Changed

- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.

## 0.11.0 - 2027-01-01

### Breaking

- The permissions of the admin area start with `admin.`, such as `admin.users.read`, and `permission("admin.…")` does not compile. Where you wrote such a name as text, such as `users.read`, add `admin.` before it. Nothing changes where you import `ReadUsers`.

## 0.10.7 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.

## 0.10.6 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.

## 0.10.5 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.10.4 - 2026-12-31

### Changed

- Update `@shivaedev/errors` from 0.25.2 to 0.26.0.

## 0.10.3 - 2026-12-25

### Changed

- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.

## 0.10.2 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.

## 0.10.1 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.

## 0.10.0 - 2026-12-23

### Breaking

- `RoleSet` has `holders` too. Every set that `roleSet` makes has it.

## 0.9.0 - 2026-12-23

### Added

- `holders(permission)` of a role set gives the names of the roles that hold a permission.

### Breaking

- `canAccess` of a role set is gone, with the types `User` and `OwnPermission`. Compare the owner in the handler, as in `requirePermission(note.authorId === user.id ? ReadNotes : ReadNotes.any)`, or ask `hasPermission` the same way where a screen decides.

## 0.8.5 - 2026-12-23

### Changed

- Update `@shivaedev/errors` from 0.23.0 to 0.23.1.

## 0.8.4 - 2026-12-22

### Changed

- Update `@shivaedev/errors` from 0.22.1 to 0.23.0.

## 0.8.3 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.8.2 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.

## 0.8.1 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.

## 0.8.0 - 2026-12-09

### Breaking

- `@shivaedev/access/requirePermission.ts` is removed; enforcing a grant during a request belongs to `@shivaedev/identity`. Replace `yield* requirePermission(yield* SessionUser, permission)` with `yield* requirePermission(permission)` from `@shivaedev/identity/server/requirePermission.ts`, which reads `SessionUser` from the environment and fails with the same `Forbidden`.
- a role set's `hasPermission(role, permission)` is replaced by `grants(role)`, which returns the grants the role declares. Replace `Access.hasPermission(role, permission)` with `hasPermission(Access.grants(role), permission)`, using `hasPermission` from `@shivaedev/access/permission.ts`.
- a role set's `requireAccess(user, permission, ownerId)` is removed, because it judged the role's declared grants instead of the session's resolved ones. Replace `yield* Access.requireAccess({ id, role }, permission, ownerId)` with `yield* requireAccess(permission, ownerId)` from `@shivaedev/identity/server/requireAccess.ts`, which reads `SessionUser` and no longer needs `Access.resolve(user.role)` first. `Access.canAccess(user, permission, ownerId)` stays as the boolean check.

## 0.7.7 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.19.0 to 0.20.0.

## 0.7.6 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.18.0 to 0.19.0.

## 0.7.5 - 2026-12-08

### Changed

- Update `@shivaedev/errors` from 0.17.0 to 0.18.0.

## 0.7.4 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.16.0 to 0.17.0.

## 0.7.3 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.

## 0.7.2 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.7.1 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.

## 0.7.0 - 2026-11-20

### Added

- `MissingPermission` in `refusal.ts` is the `cause` of every `Forbidden` that `forbidden(permission)` builds; its `permission` names the grant that was missing, for logs and for code.

### Changed

- `forbidden(permission)` says "You do not have permission to do this." instead of naming the permission, because the client shows a shared rejection's message to the person as it arrives.

### Breaking

- code that read the permission out of a `Forbidden` message reads `error.cause.permission` after checking `error.cause instanceof MissingPermission`; branch on the `Forbidden` tag, never on its message.

## 0.6.6 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.

## 0.6.5 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.6.4 - 2026-11-19

### Changed

- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.

## 0.6.3 - 2026-11-11

### Changed

- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.

## 0.6.2 - 2026-11-08

### Changed

- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.

## 0.6.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.6.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.5.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.5.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.4.2 - 2026-11-04

### Changed

- Update `@shivaedev/errors` from 0.7.0 to 0.8.0.

## 0.4.1 - 2026-11-03

### Changed

- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.

## 0.4.0 - 2026-11-03

### Breaking

- Import `AssignRoles` and `LastRoleAssigner` from `@shivaedev/identity/roles.ts` instead of `@shivaedev/access/roles.ts`, adding `@shivaedev/identity` as a direct dependency when needed. The access module is removed without a compatibility alias; access retains pure grant evaluation.

## 0.3.6 - 2026-11-02

### Changed

- Update `@shivaedev/errors` from 0.4.1 to 0.5.0.

## 0.3.5 - 2026-11-01

### Changed

- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.

## 0.3.4 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.3.0 to 0.4.0.

## 0.3.3 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.2.0 to 0.3.0.

## 0.3.2 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.1.3 to 0.2.0.

## 0.3.1 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.

## 0.3.0 - 2026-10-30

### Added

- Access exports `AssignRoles` and `LastRoleAssigner` from `@shivaedev/access/roles.ts` for shared role policy declarations.
- Identity provides `assignRole(access, userId, role)` for trusted seeds and operator commands. Supply `SqlClient` and `Reactivity`; it returns whether storage changed and uses the Users page's PostgreSQL lock, last-role-assigner guard and commit invalidation.

### Breaking

- Identity mounts with `roles` close Better Auth's `/admin/set-role`, `/admin/update-user` and `/admin/create-user` HTTP endpoints and set its admin plugin's `adminRoles` to `[]`. Remove that setup from applications. Use the admin Users page for authorized requests and identity's `assignRole` for trusted server commands.
- Admin consumers import `AssignRoles` and `LastRoleAssigner` from `@shivaedev/access/roles.ts` instead of `@shivaedev/admin/permissions.ts` and `@shivaedev/admin/users/roles.ts`. The Users page uses identity's shared assignment operation; its permission checks, typed refusal and audit log remain.

## 0.2.0 - 2026-10-30

### Added

- Access exports the `Permission` Schema and derives its type from it. Role resolution and identity session decoding use that Schema.
- Access exports `forbidden(permission)` and `unauthorized()` from `refusal.ts` for consistent permission refusals.

### Breaking

- `roleSet` refuses a role name declared more than once with a compile error. Previously `hasPermission` granted the union of every declaration's grants while `resolve` returned only the first declaration's, so the two disagreed. Merge the grants of repeated roles into one `role(...)` declaration.
- `roleSet` now infers its type parameter from the tuple of roles instead of the union of their names, so `typeof roleSet<TName>` no longer names a role set. Replace `ReturnType<typeof roleSet<TName>>` with `AccessPolicy<TName>` from `@shivaedev/access/roleSet.ts`.
- Access, identity and React now share access's grant evaluator: an `any` grant covers an `own` check for the same permission name. An `own` grant still cannot cover an `any` check. Applications that need separate capabilities must declare separate permission names; record ownership checks still belong in `canAccess` or `requireAccess`.
- Replace `Access.requirePermission(user, permission)` with `requirePermission(yield* Access.resolve(user.role), permission)` from `@shivaedev/access/requirePermission.ts`. The new function takes a signed-in user; reject an absent session with `unauthorized()` from `@shivaedev/access/refusal.ts` before resolving its role. `requireAccess` continues to handle signed-out users itself.
- Replace identity's `requirePermission(permission)` with access's `requirePermission(yield* SessionUser, permission)`. There is no identity re-export. Admin's built-in handlers use this shared enforcement.
- Access's `requireAccess` now uses the shared permission refusal message, `Permission required: <name> (<strength>)`, instead of `Access denied: <name>`. Consumers should branch on the `Forbidden` tag.

## 0.1.2 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.1.1 - 2026-10-27

### Changed

- Read the shared expected failures from `@shivaedev/errors`, the package they moved to from `@shivaedev/contract`.

## 0.1.0 - 2026-10-26

### Added

- Declare application permissions, explicit role grants and a closed role-name Schema in the browser-safe `@shivaedev/access` package. Check exact permissions and record ownership with predicates or typed `Forbidden` and `Unauthorized` enforcement effects.
- Access role sets resolve stored role strings into their decoded role and declared permissions.
- Platform resolves application roles per request, exposes grants to handlers and the client session, and enforces declared permissions on RPCs and HTTP routes.

### Breaking

- Platform removes `requireAdmin`, `hasRole`, `AuthenticatedAdmin`, `AuthenticatedOwner`, their Layers, and `adminRoute`. Declare roles and permissions with `@shivaedev/access`, pass the role set once in `betterAuthMount(options, { roles })` and reuse its returned `sessions`, or configure `sessions.roles` for another provider. Replace role middleware with a class extending `permissionMiddleware<Self>()(id, permission)`, provide `permissionLayer(Middleware, sessions)`, and use `permissionRoute(sessions, permission)` for HTTP routes. Read `SessionUser.permissions` or the client session's `user.permissions` with `hasPermission`; use the application's access policy for record ownership. Unknown stored roles fail visibly and must be migrated to declared strings.
- Admin pages require `AdminPermission` from `@shivaedev/admin/permissions.ts`. Grant its `OpenAdmin` permission to the application's operator roles and provide `permissionLayer(AdminPermission, sessions)`. User role writes and controls require Platform's `ChangeUserRoles` permission. The existing admin role-list editor and last-owner invariant retain their storage format; declare its stored combinations in the application role set until migrating that editor.
