---
"@shivaedev/account": minor
"@shivaedev/client": minor
"@shivaedev/email": minor
"@shivaedev/identity": minor
"@shivaedev/kit": minor
"@shivaedev/react": patch
---

### Added

- `@shivaedev/account`: `accountPages(AppRoute, frame)` makes the pages to sign in, sign up, choose a new password and confirm an address, for each of `accountRoutes` that your app has. One function of yours draws them all in your look.
- `@shivaedev/account`: `PasswordRow`, `SignOutButton` and `UnconfirmedNote` stand on any page or in the menu. A link to your account page that ends with `#delete-account` opens the dialog to delete the account.
- `@shivaedev/client`: A ready part that a package brings names what it needs from the app: `makeAuth()`, a contract in `connect`, or a page at an address. An app that lacks one does not compile, and TypeScript says what to add.
- `@shivaedev/identity`: The offers to sign in say with `resetsPassword` whether the server mails a link to choose a password.
- `@shivaedev/identity`: `requestPasswordReset` takes `redirectTo`, the page to go on to after the new password. The mail has it as `returnTo`.
- `@shivaedev/kit`: `SettingsRow` takes `destructive`, which draws its words in red.

### Breaking

- `@shivaedev/account`: `AccountSection` and `DataSection` find `auth` and the contract in the running app. Delete `accountSections({ … })`, import both from files of their own and write `DataSection(h, { props: { warning } })` with the words that were `goes`.
- `@shivaedev/account`: `signInWays` and `confirmEmail` are gone. Spread `accountRoutes` into `Route.union` and `accountPages(AppRoute)` into the pages instead of your own pages to sign in and sign up.
- `@shivaedev/client`: Import the types `Auth` and `AuthActions` from `@shivaedev/client/Auth.ts` instead of `@shivaedev/client/adapters/makeAuth.ts`.
- `@shivaedev/email`: `authEmailQueue` no longer takes `paths`. Give your pages the addresses `/reset-password`, `/sign-in` and `/confirm-email`.
- `@shivaedev/identity`: `password` in the offers to sign in says only that the server has passwords. Read `resetsPassword` to know whether it can mail a link.

### Changed

- `@shivaedev/identity`: The offers to sign in list every provider of the server, also those from `socialProviders` in the options of Better Auth, so their buttons appear by themselves.

### Fixed

- `@shivaedev/identity`: Somebody who goes back to the provider's page and chooses twice ends on your page to sign in, not on an error page of Better Auth.
- `@shivaedev/identity`: A wrong password with a username says "The username or the password is incorrect."
- `@shivaedev/identity`: The mails about an existing account and a forgotten password bring the person to the page that they wanted.
- `@shivaedev/react`: The account page offers a first password only where the server mails the link for it.
