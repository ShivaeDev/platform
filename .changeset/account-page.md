---
"@shivaedev/account": minor
"@shivaedev/client": minor
"@shivaedev/form": patch
"@shivaedev/kit": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/account`: The account page of an app on Effect UI. `accountSections` draws the changes of name, email address, password and sign-in accounts, the download of the person's data and the deletion of the account, and `signInWays` the buttons that sign in with a provider.
- `@shivaedev/client`: `endsSession` runs a command that ends the session, such as the deletion of an account, and the next page tells what happened.
- `@shivaedev/kit`: `Settings`, `SettingsGroup`, `SettingsRow` and `SettingsNote` draw a page of settings.
- `@shivaedev/test-story`: `httpVisitor` returns a `webSocketConstructor`. A client that gets it with the host's URL sends the visitor's current cookies whenever it connects.

### Fixed

- `@shivaedev/client`: On Effect UI, a session that replaces another one of the same person gets a new connection at once. The first command after a password change was refused with "Sign in to continue".
- `@shivaedev/form`: On Effect UI, a screen reader no longer hears two periods after a refusal that is a sentence.
