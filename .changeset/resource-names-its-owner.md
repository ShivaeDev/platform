---
"@shivaedev/create-app": patch
---

### Fixed

- An app with a resource from `create-app resource` can delete accounts and export their data again. Before, deleting an account answered "Something went wrong. Try again." and the app's own `pnpm ready` failed. In an app that already has such a resource, import `owner` from `@shivaedev/sql/owner.ts` in the resource's `server/Repository.ts` and change its field to `userId: owner(bucket(Schema.String))`.
