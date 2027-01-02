---
"@shivaedev/identity": minor
"@shivaedev/email": minor
"@shivaedev/account": minor
---

### Breaking

- `@shivaedev/identity`: `disableSignUp` leaves `emailAndPassword`. Write `signUp: false` beside `options` in `defineAuth`. It closes Google and every other way to a new account too, so leave it out where strangers may still join with Google.
- `@shivaedev/identity`: A rule in `databaseHooks` that refuses somebody now speaks to them: the ready pages show its `message` in place of "That did not work". Read your messages once as the person who gets them.
- `@shivaedev/identity`: When a mail cannot be queued or `prepareGuest` fails, the answer is 503 and no longer 403.
- `@shivaedev/identity`: `AuthEmail` has one more kind, `SignInCode`, with a `code`, no `url` and no `user.id`. An app with its own `deliver` handles it or, without codes, returns early for it. The same holds for `MoreCodes`, which has a `url` and no `user.id`. `LinkEmail` names the others.
- `@shivaedev/identity`: An app with Better Auth's `emailOTP()` among its plugins no longer starts. Take the plugin out and write `codes: true`.
- `@shivaedev/account`: `SignedOutPage` has two more values, `SignInCode` and `SignInName`. A look that lists every page names them.

### Added

- `@shivaedev/identity`: `codes: true` in `defineAuth` lets people sign in with six digits from a mail, without a password. `docs/sign-in-with-a-code.md` says how to move an app there and back.

### Changed

- `@shivaedev/identity`: A page that was open while the app changed its ways to sign in says that it has to be loaded again, and no longer asks for another try.
