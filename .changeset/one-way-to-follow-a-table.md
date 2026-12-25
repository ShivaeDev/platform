---
"@shivaedev/contract": minor
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/contract`: `readsCollections` is gone from `query`. Name the tables in `reads`, which does the same: `reads: () => [notes.list]` in place of `reads: () => [], readsCollections: [notes]`. A query that reads through a repository needs neither.
- `@shivaedev/identity`: `permissionReadPolicy` moved here from `@shivaedev/contract/permissionReadPolicy.ts`. Import it from `@shivaedev/identity/server/permissionReadPolicy.ts`. It asks for the permission itself. Write `readPolicy: permissionReadPolicy(ManageNotes.any)` in place of `permissionReadPolicy(ManageNotes.any, (required) => Effect.map(SessionUser, (user) => hasPermission(user.permissions, required)))`. A policy that asks something else is a plain function: `readPolicy: (payload, viewer) => …`.
