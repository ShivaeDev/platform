---
"@shivaedev/react": minor
"@shivaedev/identity": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/identity`: People can sign in with Google. Write `providers: ["google"]` in `defineAuth` and set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; without them the app runs and does not offer it. A confirmed address reaches the account that is already there. An account whose address nobody confirmed is never reached.
- `@shivaedev/identity`: The account client has `signInWith`, `addSignIn` and `signInOffers`, and the `Account` module has `removeSignIn`, which keeps the last way to sign in.
- `@shivaedev/react`: `SignInWays` from `@shivaedev/react/client/SignInWays.ts` shows the providers on the sign-in page and says which way was used last in this browser.
- `@shivaedev/react`: The account page lists the ways to sign in, adds and removes a Google account, and sends somebody without a password a link to set one.
- `@shivaedev/test-kits`: `fakeOauthProvider` also plays Google.

### Fixed

- `@shivaedev/identity`: Somebody without a password can delete their account. They enter their email address.

### Breaking

- `@shivaedev/identity`: Better Auth's `/link-social` needs a confirmed address, and the password of an account that has one. Use `addSignIn` of the account client, which takes the password.
- `@shivaedev/identity`: An `AccountDeletion` of your own gets `{ email, password }` in `delete`, where only one of the two is set, in place of the password.
- `@shivaedev/identity`: A `SessionPolicy` of your own that names `authTables` also needs `account.idToken`.
