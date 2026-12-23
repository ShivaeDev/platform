# @shivaedev/access

Declare which permissions each application role grants and use that policy in server enforcement and browser interfaces. Store one role string per user, with a Schema that rejects names the application does not declare.

## One policy for each application

Applications need to check what a user can do wherever the action appears. Explicit grants keep those decisions together, including the difference between acting on your own records and acting on anyone's.

```ts
import { hasPermission, permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";

const ReadUsers = permission("users.read");
const Member = role("member", [ReadUsers]);
const Operator = role("operator", [ReadUsers.any]);
const Access = roleSet(Member, Operator);

hasPermission(Access.grants("member"), ReadUsers);
hasPermission(Access.grants("member"), ReadUsers.any);
hasPermission(Access.grants("operator"), ReadUsers.any);
```

A member may read their own record and not somebody else's, so the second check returns `false`. The operator holds the explicit override and may read both.

## Declare and use access

### Permissions and roles

A permission names the domain and action, such as `users.read`, `roles.assign` or `jobs.read`. `permission(name)` declares the default strength and exposes a separate override value as `.any`. Each role receives an explicit list of grants. There are no wildcard or prefix grants. An `any` grant covers an `own` check for the same name; an `own` grant never covers an `any` check. The resolved list still contains only the explicitly declared grants.

```ts
import { AssignRoles } from "@shivaedev/identity/roles.ts";
const ReadJobs = permission("jobs.read");
const Operator = role("operator", [ReadUsers.any, AssignRoles, ReadJobs]);
const Guest = role("guest", []);
const Access = roleSet(Member, Operator, Guest);
```

Each role name is declared once in a role set, and `roleSet` refuses a repeated literal name with a compile error. A name typed only as `string` escapes that check; when it repeats a declared name, every check and `resolve` use the first declaration's grants. Library code that takes an application's role set as a parameter types it as `AccessPolicy<TName>` from `@shivaedev/access/roleSet.ts`.

Keep these declarations in application code. The package provides no persistence or runtime role editor. Add `@shivaedev/identity` for the shared `AssignRoles` permission and role-management services.

### Store and decode the role string

The role set exposes `Role`, a native Schema whose type and encoded value are the closed union of the declared names. Use it in the application's user Schema and decode database values before authorization.

```ts
import { Schema } from "effect";

type AppRole = typeof Access.Role.Type;
const AppUser = Schema.Struct({ id: Schema.String, role: Access.Role });
const decodeUser = Schema.decodeUnknownEffect(AppUser);
const decodeRole = Schema.decodeUnknownEffect(Access.Role);
```

`AppRole` is `"member" | "operator" | "guest"`. An unknown stored name fails in the typed `SchemaError` channel. `yield* Access.resolve(stored)` decodes the same Schema and returns `{ role, permissions }`, with only the grants declared for that role, decoded through the exported `Permission` Schema. `@shivaedev/identity` accepts the role set as the `roles` option of its session policy and its Better Auth mount.

### Check grants

`hasPermission(grants, permission)` from `@shivaedev/access/permission.ts` is the one rule that decides whether grants cover a permission: an `any` grant covers both strengths, and an `own` grant covers only `own`. `Access.grants(role)` returns the grants a role declares, so `hasPermission(Access.grants(role), permission)` answers for a role, and `hasPermission(user.permissions, permission)` answers for grants already resolved onto a session. `Access.holders(permission)` returns the names of the roles that hold a permission, by the same rule. Enforcing a grant during a request belongs to `@shivaedev/identity`: its permission middleware and its `requirePermission(permission)` call this same rule over the session user's grants. `forbidden(permission)` and `unauthorized()` from `@shivaedev/access/refusal.ts` construct the shared failures from `@shivaedev/errors/taxonomy.ts`. Their messages are written for the person using the application, `You do not have permission to do this.` and `Sign in to continue`, because the client shows them as they arrive. A `Forbidden` from `forbidden(permission)` carries a `MissingPermission` as its `cause`, whose `permission` names the grant that was missing, for logs and for code.

```ts
const user = { id: "alice", role: "operator" } as const;
const resolved = yield* Access.resolve(user.role);
const showAssignment = hasPermission(Access.grants(user.role), AssignRoles);
const resolvedAssignment = hasPermission(resolved.permissions, AssignRoles);
```

Use permissions in application decisions instead of comparing role names.

### Check record ownership

A grant says nothing about who owns a record, and ownership alone grants nothing. Compare the owner first, then ask for the default permission on the person's own record and for its `.any` override on somebody else's:

```ts
const canRead = hasPermission(resolved.permissions, ownerId === user.id ? ReadUsers : ReadUsers.any);
```

Enforcing this during a request belongs to `@shivaedev/identity`: a handler makes the same choice and passes it to `requirePermission`, which checks the session user's resolved grants and fails with `Forbidden`.

### Install

```sh
pnpm add @shivaedev/access effect
```
