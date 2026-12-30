---
"@shivaedev/push": minor
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/push`: The type `PushMessage` moves out of `@shivaedev/push/server/definePush.ts`; import it from `@shivaedev/push/server/PushMessage.ts`.

### Added

- `@shivaedev/push`: A message with `stays: true` and a `lifetime` remains on an Android phone when the person clears their notifications, until its lifetime ends or `Push.withdraw(owner, kind)` takes it back.
- `@shivaedev/native`: Android shows the `chip` of a message that stays beside the camera, on phones from Android 16 on whose maker allows it. This needs a store release.

### Changed

- `@shivaedev/native`: Android's settings list each kind of news under its own label, with its own sound and vibration. What a person set for the one channel before does not carry over, and that channel remains for messages that the phone could not open. This needs a store release.
