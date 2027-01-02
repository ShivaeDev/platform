# Changelog

## 0.10.7 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.4 to 0.92.5.
- Update `@shivaedev/identity` from 0.92.2 to 0.93.0.

## 0.10.6 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.3 to 0.92.4.
- Update `@shivaedev/identity` from 0.92.1 to 0.92.2.

## 0.10.5 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.2 to 0.92.3.
- Update `@shivaedev/errors` from 0.26.5 to 0.26.6.
- Update `@shivaedev/http` from 0.30.0 to 0.30.1.
- Update `@shivaedev/identity` from 0.92.0 to 0.92.1.
- Update `@shivaedev/jobs` from 0.69.10 to 0.69.11.
- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.

## 0.10.4 - 2027-01-02

### Changed

- Update `@shivaedev/contract` from 0.92.1 to 0.92.2.
- Update `@shivaedev/identity` from 0.91.0 to 0.92.0.
- Update `@shivaedev/jobs` from 0.69.9 to 0.69.10.
- Update `@shivaedev/sql` from 0.81.3 to 0.82.0.

## 0.10.3 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.92.0 to 0.92.1.
- Update `@shivaedev/identity` from 0.90.0 to 0.91.0.
- Update `@shivaedev/jobs` from 0.69.8 to 0.69.9.
- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.

## 0.10.2 - 2027-01-01

### Changed

- Update `@shivaedev/changes` from 0.21.0 to 0.21.1.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/jobs` from 0.69.7 to 0.69.8.
- Update `@shivaedev/sql` from 0.81.1 to 0.81.2.

## 0.10.1 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.91.0 to 0.91.1.
- Update `@shivaedev/identity` from 0.89.0 to 0.89.1.
- Update `@shivaedev/jobs` from 0.69.6 to 0.69.7.
- Update `@shivaedev/sql` from 0.81.0 to 0.81.1.

## 0.10.0 - 2027-01-01

### Breaking

- `PushAnswers`, `PushChoices`, `PushDevices` and `PushStanding` are plain repositories. In place of their operations, call `registerDevice`, `devicesOf`, `chooseKind` and `choicesOf` from the files of these names in `server/`.

## 0.9.4 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/http` from 0.29.0 to 0.29.1.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/jobs` from 0.69.4 to 0.69.5.
- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.

## 0.9.3 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.89.1 to 0.90.0.
- Update `@shivaedev/environment` from 0.4.1 to 0.5.0.
- Update `@shivaedev/identity` from 0.87.1 to 0.88.0.
- Update `@shivaedev/jobs` from 0.69.3 to 0.69.4.
- Update `@shivaedev/sql` from 0.79.1 to 0.80.0.

## 0.9.2 - 2027-01-01

### Changed

- Update `@shivaedev/contract` from 0.89.0 to 0.89.1.
- Update `@shivaedev/http` from 0.28.0 to 0.29.0.
- Update `@shivaedev/identity` from 0.87.0 to 0.87.1.

## 0.9.1 - 2027-01-01

### Changed

- Update `@shivaedev/changes` from 0.20.1 to 0.21.0.
- Update `@shivaedev/contract` from 0.88.0 to 0.89.0.
- Update `@shivaedev/identity` from 0.86.0 to 0.87.0.
- Update `@shivaedev/jobs` from 0.69.2 to 0.69.3.
- Update `@shivaedev/sql` from 0.79.0 to 0.79.1.

## 0.9.0 - 2027-01-01

### Added

- `Register` in `@shivaedev/push/Kind.ts` names your push once, so the compiler refuses a kind on a page that `definePush` does not name.

## 0.8.14 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.86.1 to 0.87.0.
- Update `@shivaedev/identity` from 0.85.0 to 0.85.1.

## 0.8.13 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.86.0 to 0.86.1.
- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/http` from 0.27.0 to 0.27.1.
- Update `@shivaedev/identity` from 0.84.1 to 0.85.0.
- Update `@shivaedev/jobs` from 0.69.0 to 0.69.1.
- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.

## 0.8.12 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.

## 0.8.11 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.85.0 to 0.86.0.
- Update `@shivaedev/identity` from 0.83.0 to 0.84.0.
- Update `@shivaedev/jobs` from 0.68.1 to 0.69.0.

## 0.8.10 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.3 to 0.85.0.
- Update `@shivaedev/identity` from 0.82.0 to 0.83.0.
- Update `@shivaedev/jobs` from 0.68.0 to 0.68.1.
- Update `@shivaedev/sql` from 0.78.1 to 0.78.2.

## 0.8.9 - 2026-12-31

### Changed

- The registration uses the new `jobs` list. An app that lists or spreads it changes nothing.

## 0.8.8 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/jobs` from 0.67.1 to 0.67.2.
- Update `@shivaedev/sql` from 0.77.2 to 0.78.0.

## 0.8.7 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/jobs` from 0.67.0 to 0.67.1.
- Update `@shivaedev/sql` from 0.77.1 to 0.77.2.

## 0.8.6 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.

## 0.8.5 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.

## 0.8.4 - 2026-12-31

### Fixed

- A phone gets no more notifications once its session has ended anywhere, such as on the Sessions page of the admin area. Phones registered before this version follow at the next start of the app.

## 0.8.3 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.0 to 0.84.1.
- Update `@shivaedev/identity` from 0.78.0 to 0.78.1.

## 0.8.2 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.83.0 to 0.84.0.
- Update `@shivaedev/identity` from 0.77.1 to 0.78.0.

## 0.8.1 - 2026-12-31

### Changed

- The query `phones.news` also says the `sound` of each kind. Deploy the host before a page that uses this version.

## 0.8.0 - 2026-12-31

### Added

- A person's choice to hear nothing of a kind works on both phones. An installed app from before this version still rings.
- The handler of `answerRoute` gets what the person typed as `text`.
- A message with a `picture` shows it, from a path on your host or an `https` address. An app from before this version shows the message without it.
- `Push.update` changes what stands on a person's phones in place and without a sound.
- A message that stays shows a bar with `progress` and counts down to `countdown`, on both phones and beside the camera. It needs a new store release of the app.
- A kind of news says how it makes itself noticed. `urgency: "quiet"` puts it into the list without a sound or a banner, `urgency: "urgent"` gets it through a Focus on the iPhone and through Do Not Disturb on Android where the person lets reminders through, and `sound` names a sound of the app. An installed app from before this version rings as it did.

### Breaking

- Run `pnpm migrate` for the new column `silent` of `push_choices`.
- Run `pnpm migrate` for the new columns `token` and `sealed` of `push_standing`.

## 0.7.0 - 2026-12-31

### Added

- A message with `stays` now stays on an iPhone with iOS 18 too, as a Live Activity on the lock screen and in the Dynamic Island with its `chip`, and `Push.withdraw` takes it away. It goes after eight hours at the latest. It needs a new store release of the app; until then, and on an older iPhone, the message arrives as before.
- `allowsNoLiveActivities` on the phones of `pushPhones()` lets a story send to an iPhone that keeps nothing in sight.

### Changed

- In a story, `showing` of an iPhone from `pushPhones()` no longer lists what the app withdrew or what stood for eight hours.

### Breaking

- Run `pnpm migrate` for the new table `push_standing` and the new column `starts` of `push_devices`. An app whose own migration made the push tables gets both the same way.

## 0.6.0 - 2026-12-30

### Added

- A message with `stays: true` and a `lifetime` remains on an Android phone when the person clears their notifications, until its lifetime ends or `Push.withdraw(owner, kind)` takes it back.

### Breaking

- The type `PushMessage` moves out of `@shivaedev/push/server/definePush.ts`; import it from `@shivaedev/push/server/PushMessage.ts`.

## 0.5.4 - 2026-12-28

### Changed

- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.

## 0.5.3 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.
- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.

## 0.5.2 - 2026-12-26

### Changed

- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.
- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.

## 0.5.1 - 2026-12-25

### Changed

- Update `@shivaedev/changes` from 0.19.0 to 0.20.0.
- Update `@shivaedev/contract` from 0.81.0 to 0.81.1.
- Update `@shivaedev/identity` from 0.75.0 to 0.76.0.
- Update `@shivaedev/jobs` from 0.66.1 to 0.66.2.
- Update `@shivaedev/sql` from 0.75.0 to 0.76.0.

## 0.5.0 - 2026-12-25

### Added

- A person can turn each kind of news on and off, and `send` reaches no phone of somebody who turned the kind off.

### Breaking

- `definePush` needs `news`, which names each kind of notification once with its label and its message, and `Push.send(owner, message)` is now `Push.send(owner, kind, about)`. Move the texts of your messages into `news`. An app that already stores such choices copies them in a migration that first runs `pushTables.apply` from `@shivaedev/push/server/pushTables.ts` and then inserts a row with `owner`, `kind` and `wanted` into `push_choices` for each choice that differs from the kind's start or that the person was asked about.

## 0.4.9 - 2026-12-25

### Changed

- Update `@shivaedev/contract` from 0.80.0 to 0.81.0.
- Update `@shivaedev/http` from 0.24.0 to 0.25.0.
- Update `@shivaedev/identity` from 0.73.0 to 0.74.0.
- Update `@shivaedev/jobs` from 0.65.0 to 0.66.0.

## 0.4.8 - 2026-12-25

### Changed

- `Phones` is guarded by `AuthenticatedUser`.

## 0.4.7 - 2026-12-25

### Changed

- Update `@shivaedev/contract` from 0.79.1 to 0.79.2.
- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/http` from 0.23.0 to 0.24.0.
- Update `@shivaedev/identity` from 0.72.3 to 0.72.4.
- Update `@shivaedev/jobs` from 0.63.1 to 0.64.0.
- Update `@shivaedev/sql` from 0.72.1 to 0.73.0.

## 0.4.6 - 2026-12-25

### Changed

- Update `@shivaedev/jobs` from 0.63.0 to 0.63.1.

## 0.4.5 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.

## 0.4.4 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.

## 0.4.3 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.

## 0.4.2 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.3 to 0.72.0.

## 0.4.1 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.
- Update `@shivaedev/identity` from 0.71.2 to 0.71.3.
- Update `@shivaedev/jobs` from 0.62.9 to 0.63.0.

## 0.4.0 - 2026-12-24

### Breaking

- `Push.send` no longer fails with `PushTooLarge`, and `@shivaedev/push/server/PushTooLarge.ts` is gone. A text that is too long arrives shortened with "…". Remove what handled the failure, such as `failures: { PushTooLarge: "message" }` in a screen.

## 0.3.0 - 2026-12-24

### Breaking

- `definePush` returns `registration` in place of `producerLayer`, `workerLayer` and `worker`. Export it `satisfies AppModule` from any source file, and delete push from your own module's `services` and `workers`, together with your `pushTransportLayer()`. A story puts the `layer` of `pushPhones()` into the app's `replacements`.
- `pushMigration` is gone, because `registration` makes the tables. In a migration that has run, replace the import with the statements it ran, which are the two `create table` and two `create index` of `pushTables` without `if not exists`. Delete a migration that has not run anywhere.

## 0.2.10 - 2026-12-24

### Fixed

- The stored phones carry that mark. The phone that the person keeps gets notifications again once the app has sent its registration, so send it at each start and not only after a sign-in.

## 0.2.9 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/jobs` from 0.62.5 to 0.62.6.
- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.2.8 - 2026-12-23

### Changed

- Update `@shivaedev/jobs` from 0.62.4 to 0.62.5.
- Update `@shivaedev/sql` from 0.69.0 to 0.70.0.

## 0.2.7 - 2026-12-23

### Changed

- Update `@shivaedev/jobs` from 0.62.3 to 0.62.4.
- Update `@shivaedev/sql` from 0.68.3 to 0.69.0.

## 0.2.6 - 2026-12-23

### Changed

- Update `@shivaedev/jobs` from 0.62.2 to 0.62.3.
- Update `@shivaedev/sql` from 0.68.2 to 0.68.3.

## 0.2.5 - 2026-12-23

### Changed

- Update `@shivaedev/jobs` from 0.62.1 to 0.62.2.
- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.

## 0.2.4 - 2026-12-23

### Changed

- Update `@shivaedev/jobs` from 0.62.0 to 0.62.1.
- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.

## 0.2.3 - 2026-12-23

### Changed

- Update `@shivaedev/environment` from 0.3.0 to 0.4.0.
- Update `@shivaedev/jobs` from 0.61.0 to 0.62.0.
- Update `@shivaedev/sql` from 0.67.0 to 0.68.0.

## 0.2.2 - 2026-12-23

### Changed

- Update `@shivaedev/errors` from 0.23.1 to 0.24.0.
- Update `@shivaedev/http` from 0.21.1 to 0.22.0.
- Update `@shivaedev/jobs` from 0.60.0 to 0.61.0.
- Update `@shivaedev/sql` from 0.66.1 to 0.67.0.

## 0.2.1 - 2026-12-23

### Changed

- Update `@shivaedev/environment` from 0.2.1 to 0.3.0.
- Update `@shivaedev/errors` from 0.23.0 to 0.23.1.
- Update `@shivaedev/http` from 0.21.0 to 0.21.1.
- Update `@shivaedev/jobs` from 0.59.0 to 0.60.0.
- Update `@shivaedev/sql` from 0.66.0 to 0.66.1.

## 0.2.0 - 2026-12-22

### Breaking

- `send` no longer takes `collapseId`, and `CollapseIdTooLong` is gone with it. Remove the field and the error's handling. Each message now shows as its own notification, and a repeated delivery still replaces its first copy. Phones with an older build of the app open the new messages, and messages that were queued before the upgrade are still delivered.
- `definePush` no longer takes `answers.lifetime`. Remove it. An answer is always valid for a week.

## 0.1.4 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.19.0 to 0.20.0.
- Update `@shivaedev/jobs` from 0.57.0 to 0.58.0.
- Update `@shivaedev/sql` from 0.64.0 to 0.65.0.

## 0.1.3 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.
- Update `@shivaedev/jobs` from 0.56.0 to 0.57.0.

## 0.1.2 - 2026-12-22

### Changed

- Update `@shivaedev/jobs` from 0.55.0 to 0.56.0.

## 0.1.1 - 2026-12-22

### Changed

- Update `@shivaedev/environment` from 0.2.0 to 0.2.1.
- Update `@shivaedev/errors` from 0.22.0 to 0.22.1.
- Update `@shivaedev/http` from 0.18.0 to 0.18.1.
- Update `@shivaedev/jobs` from 0.54.0 to 0.55.0.
- Update `@shivaedev/sql` from 0.63.2 to 0.64.0.

## 0.1.0 - 2026-12-21

### Added

- `@shivaedev/push` sends notifications to an app's phones straight through APNs and FCM, with each message sealed by the phone's own AES-256-GCM device key so Apple, Google, job storage and logs see only the app's placeholder and sealed text; the app's database still holds device keys and answer data in plain text. The owner id and the collapse id are not sealed, so apps use opaque collapse ids. An app calls `definePush({ placeholder, answers })` once. It returns `send(owner, message)`, which refuses a payload over 4096 bytes with `PushTooLarge` and a collapse id over 64 bytes with `CollapseIdTooLong` and queues one durable delivery per phone, at least once, the producer and worker Layers, and `answerRoute(handler)`, which serves `POST /push/answer` for background notification buttons. A message's optional `lifetime` reaches APNs and FCM and drops a delivery that runs too late, and a delivery is dropped when its phone was registered again for another owner or with a new key. `PushDevices` registers, forgets and lists phones by owner, `pushMigration` creates their tables, and `pushTransportLayer()` sends with the keys in `APNS_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC` and `FCM_SERVICE_ACCOUNT`. Only APNs's 410 and FCM's `UNREGISTERED` or invalid `message.token` forget a phone; outages retry for about an hour, and a 429 or 503 defers. Delivery is at least once and not in order; Android uses the sealed `k`, else `i`, as the notification tag. `wire.ts` holds the registration and sealed-message Schemas the phone side shares, and `pushPhones()` gives app stories phones that stand in for Apple and Google.
