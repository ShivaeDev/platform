---
"@shivaedev/push": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/push`: `definePush` needs `news`, which names each kind of notification once with its label and its message, and `Push.send(owner, message)` is now `Push.send(owner, kind, about)`. Move the texts of your messages into `news`. An app that already stores such choices copies them in a migration that first runs `pushTables.apply` from `@shivaedev/push/server/pushTables.ts` and then inserts a row with `owner`, `kind` and `wanted` into `push_choices` for each choice that differs from the kind's start or that the person was asked about.

### Added

- `@shivaedev/push`: A person can turn each kind of news on and off, and `send` reaches no phone of somebody who turned the kind off.
- `@shivaedev/native`: `NotificationSection` draws the switches for the kinds of news, and `useNotificationOffer` lets a screen offer one kind once.
- `@shivaedev/react`: `settingsRows.ts` has the rows of `AccountSection` and a row with a switch for the settings of other packages.
