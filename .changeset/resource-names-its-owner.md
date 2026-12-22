---
"@shivaedev/create-app": patch
---

### Fixed

- `create-app resource` marks the account that owns a row. Before, an app with a generated resource could neither delete an account nor export its data, and its own `pnpm ready` failed. In an app that already has one, add `import { owner } from "@shivaedev/sql/owner.ts";` to the resource's `server/Repository.ts` and change its field to `userId: owner(bucket(Schema.String))`.
