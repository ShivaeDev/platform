---
"@shivaedev/identity": minor
"@shivaedev/server": minor
"@shivaedev/admin": minor
"@shivaedev/feedback": patch
---

### Added

- `@shivaedev/identity`: Strangers can try an app with one press, without an address or a password. Name `guests` in `defineAuth`, make their first data with `prepareGuest` of `betterAuthMount`, and start one with `startGuest` from `@shivaedev/identity/client/startGuest.ts`. `createGuest` of `UserProvisioning` makes people for them to meet, and `asUser` from `@shivaedev/identity/server/asUser.ts` acts as one of them.
- `@shivaedev/server`: An app with guests erases them and all they own a day after they came.
- `@shivaedev/admin`: Guests are not among the people, the sessions, the new people or what is used. A number from `countUsage` includes them without naming anybody.

### Breaking

- `@shivaedev/identity`: An own implementation of `UserDirectory` needs `accountHolders(ids)`, which answers which of the ids belong to people who are not guests, and one of `UserProvisioning` needs `createGuest(name)`.

### Changed

- `@shivaedev/feedback`: What a guest writes is in the inbox only and brings no mail.
