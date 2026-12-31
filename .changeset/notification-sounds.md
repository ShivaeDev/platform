---
"@shivaedev/push": minor
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/native`: An app with the `push` part asks Apple for one more right. Before the next `release ios`, tick **Time Sensitive Notifications** on the app's own App ID. An `ios.entitlements` of your own that names `com.apple.developer.usernotifications.time-sensitive` goes away.

### Added

- `@shivaedev/push`: A kind of news says how it makes itself noticed. `urgency: "quiet"` puts it into the list without a sound or a banner, `urgency: "urgent"` gets it through a Focus on the iPhone and through Do Not Disturb on Android where the person lets reminders through, and `sound` names a sound of the app. An installed app from before this version rings as it did.
- `@shivaedev/native`: `sounds` of the `push` part names the app's own sounds, WAV files that both phones play. They need a new store release.
