---
"@shivaedev/admin": patch
"@shivaedev/server": patch
"@shivaedev/identity": patch
"@shivaedev/push": patch
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/sql`: `owner(schema, { device: true })` marks a row that stands for one of a person's devices. Identity deletes these rows when the person gets a new password.

### Changed

- `@shivaedev/admin`: An error that returns after seven days without it is mailed again. Until now, one that stood on the Errors page was never mailed a second time.
- `@shivaedev/server`: One failure with two reasons is two errors on the Errors page and in the mail, such as an `AiError` for an overloaded assistant and one for a used-up credit. Errors that carry such a reason are listed and mailed once more after the update.
- `@shivaedev/server`: The Errors page and the mail say on which page of the app a signed-in person's browser error happened, without the query of its address. The same message on two pages is two errors. Reports without a sign-in stay one error.

### Fixed

- `@shivaedev/identity`: A changed or reset password also deletes the person's rows that are marked with `owner(schema, { device: true })`, so a lost phone gets no more notifications.
- `@shivaedev/push`: The stored phones carry that mark. The phone that the person keeps gets notifications again once the app has sent its registration, so send it at each start and not only after a sign-in.
