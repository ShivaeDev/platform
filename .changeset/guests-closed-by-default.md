---
"@shivaedev/contract": minor
"@shivaedev/identity": minor
---

### Breaking

- `@shivaedev/identity`: An operation refuses [guests](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) unless it says so. Add `guests: true` to every query and command that somebody who tries your app may use, and leave it out where a call costs money or leaves the app. A check such as `requirePermission(OwnAccount)`, which only kept guests out, can go. An app whose `defineAuth` names no `guests` changes nothing.

### Added

- `@shivaedev/contract`: `query` and `command` take `guests: true`, which opens the operation to guests. A command that is not open answers `Forbidden`, a query `QueryReadDenied`, both before `run` starts.
