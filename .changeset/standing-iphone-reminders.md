---
"@shivaedev/push": minor
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/native`: An app with the `push` part has one more extension on the iPhone. Before the next `release ios`, register an App ID with `.standing` behind your `id`, and turn on **Broadcast Capability** under Push Notifications of the app's own App ID. [Set push up once](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#set-push-up-once) has the steps.
- `@shivaedev/push`: Run `pnpm migrate` for the new table `push_standing` and the new column `starts` of `push_devices`. An app whose own migration made the push tables gets both the same way.

### Added

- `@shivaedev/push`: A message with `stays` now stays on an iPhone with iOS 18 too, as a Live Activity on the lock screen and in the Dynamic Island with its `chip`, and `Push.withdraw` takes it away. It goes after eight hours at the latest. It needs a new store release of the app; until then, and on an older iPhone, the message arrives as before.
- `@shivaedev/native`: An iPhone puts the notifications of each kind of news into a stack of its own, after the same store release.
- `@shivaedev/push`: `allowsNoLiveActivities` on the phones of `pushPhones()` lets a story send to an iPhone that keeps nothing in sight.

### Changed

- `@shivaedev/push`: In a story, `showing` of an iPhone from `pushPhones()` no longer lists what the app withdrew or what stood for eight hours.
