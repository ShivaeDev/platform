---
"@shivaedev/native": minor
"@shivaedev/push": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/native`: `NotificationRow` is the row of one kind of news for a list of your own, and `NotificationSettingsRow` opens the phone's settings for the app's notifications. Opening them needs a new store release.
- `@shivaedev/native`: Android's settings list every kind of news once the person allows notifications, and no longer only after its first message. It needs a new store release.
- `@shivaedev/test-kits`: `fakePush` says what Android's settings list with `kindsInSettings` and how often the app opened them with `settingsOpened`. `opensSettings: false` is an older store build.

### Breaking

- `@shivaedev/native`: On Android, `NotificationSection` leaves the sound to the phone's settings, which it opens. It has a switch only for a kind that starts off or that the person chose in the app. A story of an Android phone that chose in a kind's list turns its switch instead.
- `@shivaedev/native`: A kind that somebody set to "Silent" on an Android phone rings there again after the next store release. They silence it in the phone's settings.

### Changed

- `@shivaedev/push`: The query `phones.news` also says the `sound` of each kind. Deploy the host before a page that uses this version.
