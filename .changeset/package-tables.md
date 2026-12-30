---
"@shivaedev/sql": minor
"@shivaedev/contract": minor
"@shivaedev/admin": minor
---

### Added

- `@shivaedev/sql`: `packageTables` from `@shivaedev/sql/packageTables.ts` makes the schema component of a package that brings its own tables: it creates them under a lock in one transaction, and says what is missing.
- `@shivaedev/contract`: `rebuildGroup` from `@shivaedev/contract/rebuildGroup.ts` gives every RPC of a group its middleware in another order.
- `@shivaedev/admin`: `usePages` from `@shivaedev/admin/client/usePages.ts` keeps the place of somebody who goes through the pages of a list, for the `Pager` of an admin page.
