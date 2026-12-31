---
"@shivaedev/client": minor
"@shivaedev/contract": minor
"@shivaedev/kit": minor
"@shivaedev/native": minor
"@shivaedev/push": minor
"@shivaedev/react": patch
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/native`: Notification settings for apps on Effect UI. `NotificationSection(h)` turns notifications on and has a row for each kind of news, `NotificationOffer(h, title, { kind })` offers one kind beside the thing itself, `AskForNotifications(h, { kind })` lets the phone ask, and `notificationsArrive` says whether anything arrives. They need `@shivaedev/kit`.
- `@shivaedev/push`: `Register` in `@shivaedev/push/Kind.ts` names your push once, so the compiler refuses a kind on a page that `definePush` does not name.
- `@shivaedev/kit`: `keepsPlace(h)` moves the focus on when the button that somebody pressed goes with its answer. A `Select` in a `List` is a row.
- `@shivaedev/contract`: `connectionRenewals` counts the new connections, for what the server ties to a session.

### Breaking

- `@shivaedev/native`: An app on Effect UI no longer passes `parts: [phonesPart(api.phones, client)]` to `sessionApp`. Remove it, because handing `push` to `startNative` is enough, and connect the client with `phones: Phones` from `@shivaedev/push/generated/Phones.ts`.

### Fixed

- `@shivaedev/native`: Notifications arrive when somebody refused them first and allows them later in the phone's settings. The app offered to turn them on again until now.
- `@shivaedev/native`: A phone that the host could not register at the start of the app is registered as soon as the host answers, on Effect UI.
- `@shivaedev/native`: A phone gets notifications again right after its person chose a new password, not only at the next start of the app.
- `@shivaedev/client`: A phone still gets notifications after a sign-out that failed.
- `@shivaedev/react`: A phone still gets notifications after a sign-out that failed.
- `@shivaedev/client`: A screen reader hears the corner with the notices as "Notices", so it is not mistaken for the settings of the notifications. A story kit that reads it by `[aria-label=Notifications]` reads `[aria-label=Notices]` now.
- `@shivaedev/test-kits`: `personSets("unasked")` makes the phone a new one that never asked, and `personAnswers` waits for the question.
