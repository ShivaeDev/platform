---
"@shivaedev/identity": minor
---

### Fixed

- A person who sets a new password through the reset link also disconnects every AI client they had connected, just as it ends their sessions. Until now a client that somebody else had connected with the old password stayed in.

### Breaking

- `betterAuthMount` has no `onPasswordReset` and `server/better-auth/PasswordReset.ts` is gone. If your app used it to call `revokeAllClients`, delete that code: the mount does it. For anything else, use Better Auth's own `emailAndPassword.onPasswordReset` in the options of `defineAuth`.
