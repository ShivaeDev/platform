---
"@shivaedev/identity": minor
---

### Added

- `accountClient(client)` from `@shivaedev/identity/client/account.ts` turns an application's Better Auth client into three commands that a form hook such as React's `useCreate` takes directly: `requestPasswordReset({ email })`, `resetPassword({ newPassword, token })` and `changePassword({ currentPassword, newPassword })`. A wrong or unusable password and a malformed address show at their own field, and every other refusal carries a sentence for the person, so the application writes no wrapper and handles no code for these calls. Passwords are `Redacted`. `changePassword` always signs out the person's other devices.
