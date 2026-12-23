---
"@shivaedev/identity": minor
---

### Added

- `accountClient(client)` from `@shivaedev/identity/client/account.ts` turns an application's Better Auth client into the commands of its account pages: sign up, sign in and sign out, send the confirmation again and confirm with a token, change the name, the password and the email address, and ask for and use a reset link. A form hook such as React's `useCreate` takes each one directly. A refusal shows its own sentence at the field that it is about, and carries its `code` for an application with words of its own. Passwords are `Redacted`.
- The answer to a sign-up says whether the person is signed in. In a browser, the body of an auth answer keeps `token: null` where there is no session; a token itself is still removed.

### Breaking

- `changeEmail` from `@shivaedev/identity/client/changeEmail.ts` is gone. Call `accountClient(client).changeEmail`, with the password in `Redacted.make`. Its failure is a refusal with a `code`, not an `AuthFailure`.
