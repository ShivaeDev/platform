---
"@shivaedev/react": minor
"@shivaedev/identity": minor
"@shivaedev/build": patch
"@shivaedev/server": patch
---

### Added

- `@shivaedev/react`: The account page is ready. `AccountSection` from `@shivaedev/react/client/AccountSection.ts` changes the name, the email address and the password. `DataSection` from `@shivaedev/react/client/DataSection.ts` gives people a file with everything that is theirs and deletes their account. A guest sees neither, only what the app gives as `forGuest`. Both need the `Account` module of `@shivaedev/identity` on the server.
- `@shivaedev/identity`: The `Account` module has a `profile` query and a `copyLink` command. `copyLink` answers an address at which the host gives out the person's data, once and within five minutes. A new password ends an address that is still open.

### Changed

- `@shivaedev/build`: The build finds the classes of the account page by itself.
- `@shivaedev/server`: The operations of a module may use `SessionPolicy`, which the host provides.

### Breaking

- `@shivaedev/identity`: `accountData(auth).exportAccount` is gone. Place `DataSection` and delete your own export, or open the address that `copyLink` answers.
- `@shivaedev/identity`: A `SessionPolicy` of your own that names `authTables` also needs `account`, `verification` and `user.emailVerified`.
