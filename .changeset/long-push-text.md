---
"@shivaedev/push": minor
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/push`: `Push.send` no longer fails with `PushTooLarge`, and `@shivaedev/push/server/PushTooLarge.ts` is gone. A text that is too long arrives shortened with "…". Remove what handled the failure, such as `failures: { PushTooLarge: "message" }` in a screen.

### Changed

- `@shivaedev/create-app`: `create-app resource` prints only the two commands that are left to run, `pnpm format` and `pnpm dev`.
