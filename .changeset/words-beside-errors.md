---
"@shivaedev/admin": minor
"@shivaedev/build": minor
"@shivaedev/contract": minor
"@shivaedev/errors": minor
"@shivaedev/feedback": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/feedback`: a new package. People tell you what gets in their way, from a button, from a page that failed, and after presses that do nothing. You read it in the admin area and get a mail for each message.
- `@shivaedev/react`: a module's `crashed` component shows under a page that failed, for signed-in people, and gets the request id that the error log has for this failure.
- `@shivaedev/admin`: a screen's `besideError` component shows under each error of the Errors page and gets that error's id. `errorOfRequest` finds the error of a request.
- `@shivaedev/errors`: `InternalServerError` carries the `requestId` under which the server logged the failure.
- `@shivaedev/contract`: `lastSteps()` names the last ten steps of this browser: the commands it sent, and what the app gave to `recordStep`.
- `@shivaedev/server`: a browser's error report may carry an `id`, which the log keeps as the request id.
- `@shivaedev/build`: an app that has `@shivaedev/feedback` gets the styles of its dialog and inbox.

### Changed

- `@shivaedev/react`: the message of a page that failed stands higher, so what a module shows under it fits on a phone.
