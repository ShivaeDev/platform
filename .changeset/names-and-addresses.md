---
"@shivaedev/email": patch
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: `addresses` of `UserDirectory` gives only confirmed email addresses, so an app no longer writes to somebody whose address another person typed in. An app that lets people in before they confirm tells them on the screen that mails start after that. A service of your own that looked at `emailVerified` first can go.

### Fixed

- `@shivaedev/identity`: A person's name is trimmed and cut after 100 characters, when they sign up, change it or arrive from a provider. Before, one endless name made every list that shows it slow for everybody else.
