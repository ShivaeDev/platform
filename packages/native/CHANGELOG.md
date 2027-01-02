# Changelog

## 0.32.0 - 2027-01-02

### Breaking

- `client/NotificationRow.ts`, `client/NotificationSection.ts`, `client/NotificationSettingsRow.ts`, `client/TabBar.ts`, `client/phonesModule.ts` and `client/useNotificationOffer.ts` are gone, and so is `askForPush` of `client/pushPermission.ts`. What stands under `client/ui` takes their place.

## 0.31.0 - 2027-01-02

### Added

- `release android` runs on Linux when `ANDROID_SIGNING_PASSWORD_REFERENCE` names where 1Password has the password of the upload key. A Mac still reads it from its Keychain.

### Breaking

- A release build that you start with Gradle or Android Studio stops. Make it with `shivaedev-native release android --dry-run`.

## 0.30.0 - 2027-01-02

### Added

- What an app downloads opens the phone's share sheet. Until now a download in the installed app did nothing. Android needs a new build of the app for it.

### Breaking

- `release android` reads the password of the upload key from the Mac's Keychain again, from the same entry as before 0.27: service `<app id>-android-upload`, with the key's alias as the account. Run `sync`, and delete the `.password` file beside your keystore if you wrote one. A release for Android needs a Mac again and stops on Linux.

## 0.29.7 - 2027-01-02

### Changed

- Update `@shivaedev/client` from 0.13.0 to 0.13.1.
- Update `@shivaedev/contract` from 0.92.1 to 0.92.2.
- Update `@shivaedev/identity` from 0.91.0 to 0.92.0.
- Update `@shivaedev/kit` from 0.9.0 to 0.10.0.
- Update `@shivaedev/push` from 0.10.3 to 0.10.4.
- Update `@shivaedev/react` from 0.110.0 to 0.110.1.

## 0.29.6 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.12.0 to 0.13.0.
- Update `@shivaedev/contract` from 0.92.0 to 0.92.1.
- Update `@shivaedev/identity` from 0.90.0 to 0.91.0.
- Update `@shivaedev/push` from 0.10.2 to 0.10.3.
- Update `@shivaedev/react` from 0.109.7 to 0.110.0.

## 0.29.5 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.11.0 to 0.12.0.
- Update `@shivaedev/contract` from 0.91.1 to 0.92.0.
- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/errors` from 0.26.4 to 0.26.5.
- Update `@shivaedev/http` from 0.29.1 to 0.30.0.
- Update `@shivaedev/identity` from 0.89.1 to 0.90.0.
- Update `@shivaedev/kit` from 0.8.1 to 0.9.0.
- Update `@shivaedev/push` from 0.10.1 to 0.10.2.
- Update `@shivaedev/react` from 0.109.6 to 0.109.7.

## 0.29.4 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.10.0 to 0.11.0.
- Update `@shivaedev/contract` from 0.91.0 to 0.91.1.
- Update `@shivaedev/identity` from 0.89.0 to 0.89.1.
- Update `@shivaedev/kit` from 0.8.0 to 0.8.1.
- Update `@shivaedev/push` from 0.10.0 to 0.10.1.
- Update `@shivaedev/react` from 0.109.5 to 0.109.6.

## 0.29.3 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.9.0 to 0.10.0.
- Update `@shivaedev/contract` from 0.90.1 to 0.91.0.
- Update `@shivaedev/identity` from 0.88.1 to 0.89.0.
- Update `@shivaedev/kit` from 0.7.2 to 0.8.0.
- Update `@shivaedev/push` from 0.9.4 to 0.10.0.
- Update `@shivaedev/react` from 0.109.4 to 0.109.5.

## 0.29.2 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.8.1 to 0.9.0.
- Update `@shivaedev/contract` from 0.90.0 to 0.90.1.
- Update `@shivaedev/errors` from 0.26.3 to 0.26.4.
- Update `@shivaedev/http` from 0.29.0 to 0.29.1.
- Update `@shivaedev/identity` from 0.88.0 to 0.88.1.
- Update `@shivaedev/kit` from 0.7.1 to 0.7.2.
- Update `@shivaedev/push` from 0.9.3 to 0.9.4.
- Update `@shivaedev/react` from 0.109.3 to 0.109.4.

## 0.29.1 - 2027-01-01

### Changed

- Update `@shivaedev/client` from 0.8.0 to 0.8.1.
- Update `@shivaedev/contract` from 0.89.1 to 0.90.0.
- Update `@shivaedev/environment` from 0.4.1 to 0.5.0.
- Update `@shivaedev/identity` from 0.87.1 to 0.88.0.
- Update `@shivaedev/kit` from 0.7.0 to 0.7.1.
- Update `@shivaedev/push` from 0.9.2 to 0.9.3.
- Update `@shivaedev/react` from 0.109.2 to 0.109.3.

## 0.29.0 - 2027-01-01

### Added

- An app says under `asks` why it wants the camera and the microphone, and both phones get what they need for it. A purpose for either under `ios.purposes` still works.

## 0.28.0 - 2027-01-01

### Added

- `KeepScreenOn` keeps the screen on for as long as it is on the page of an app on Effect UI, and `LightTap` and `Vibrate` are commands that an update runs, also in a browser.
- With the `tabBar` part, the phone draws the `TabBar` of `kit` that stands on a page of Effect UI, and a tap presses the page's own link or button.

### Fixed

- The installed Android app offers the camera beside the photos on the phone wherever the page asks for an image, as browsers and iPhones do. Before, it offered only photos that existed. This needs a store release.
- An icon with an ellipse, such as `DatabaseIcon`, is drawn whole in the phone's tab bar.

## 0.27.0 - 2027-01-01

### Added

- `release android` runs on Linux too, for example for an agent in the cloud.
- People sign in with Google in the installed app on Android and iPhone, and add a Google account on the account page. Google opens in the phone's browser and leads back into the app. An app that has Google on the web writes nothing for it. Run `sync` and release a new build to both stores.
- Notification settings for apps on Effect UI. `NotificationSection(h)` turns notifications on and has a row for each kind of news, `NotificationOffer(h, title, { kind })` offers one kind beside the thing itself, `AskForNotifications(h, { kind })` lets the phone ask, and `notificationsArrive` says whether anything arrives. They need `@shivaedev/kit`.

### Fixed

- Notifications arrive when somebody refused them first and allows them later in the phone's settings. The app offered to turn them on again until now.
- A phone that the host could not register at the start of the app is registered as soon as the host answers, on Effect UI.
- A phone gets notifications again right after its person chose a new password, not only at the next start of the app.

### Breaking

- The password of the Android upload key lies in a file beside its keystore instead of in the Mac's Keychain. The file has the keystore's name and ends in `.password`: `~/keys/notes-upload.password` belongs to `~/keys/notes-upload.jks`. Write it once with `(umask 077; security find-generic-password -s <app id>-android-upload -a <alias> -w > ~/keys/notes-upload.password)` and run `sync`.
- In an app that has Google on the web, the buttons for Google also show in the installed app, and they do nothing in store builds from before this release. With the `updates` part, release a new build and raise `minimumBuild` to it in the same commit, before you deploy.
- An app on Effect UI no longer passes `parts: [phonesPart(api.phones, client)]` to `sessionApp`. Remove it, because handing `push` to `startNative` is enough, and connect the client with `phones: Phones` from `@shivaedev/push/generated/Phones.ts`.

## 0.26.0 - 2026-12-31

### Added

- `shivaedev-native sync` adds the packages that the phone app or a new part needs by itself, with the override that keeps one copy of Capacitor in the app. It prints what it added.

### Changed

- `shivaedev-native sync` prepares both phones at once and no longer lets Capacitor report each run to its maker, so it takes about a fifth less time.

### Breaking

- `nativeRoutes(nativeApp)` from `server/nativeRoutes.ts` takes the place of `nativeAssociation(nativeApp)` and `nativeUpdates(nativeApp)`. Put it once among the routes of your host and remove the other two.

## 0.25.2 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.3.0 to 0.4.0.
- Update `@shivaedev/contract` from 0.86.0 to 0.86.1.
- Update `@shivaedev/errors` from 0.26.2 to 0.26.3.
- Update `@shivaedev/http` from 0.27.0 to 0.27.1.
- Update `@shivaedev/identity` from 0.84.1 to 0.85.0.
- Update `@shivaedev/push` from 0.8.12 to 0.8.13.
- Update `@shivaedev/react` from 0.108.0 to 0.108.1.

## 0.25.1 - 2026-12-31

### Changed

- Update `@shivaedev/client` from 0.2.0 to 0.3.0.
- Update `@shivaedev/identity` from 0.84.0 to 0.84.1.
- Update `@shivaedev/push` from 0.8.11 to 0.8.12.
- Update `@shivaedev/react` from 0.107.0 to 0.108.0.

## 0.25.0 - 2026-12-31

### Added

- An app on Effect UI runs on the phone. `phonesPart` registers the phone for notifications, and a link that opens the app reaches Effect UI's router.

## 0.24.9 - 2026-12-31

### Changed

- `@shivaedev/client` is a peer beside `@shivaedev/react`.

## 0.24.8 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.3 to 0.27.0.
- Update `@shivaedev/identity` from 0.81.0 to 0.82.0.
- Update `@shivaedev/push` from 0.8.8 to 0.8.9.
- Update `@shivaedev/react` from 0.105.5 to 0.105.6.

## 0.24.7 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.2 to 0.84.3.
- Update `@shivaedev/errors` from 0.26.1 to 0.26.2.
- Update `@shivaedev/http` from 0.26.2 to 0.26.3.
- Update `@shivaedev/identity` from 0.80.1 to 0.81.0.
- Update `@shivaedev/push` from 0.8.7 to 0.8.8.
- Update `@shivaedev/react` from 0.105.4 to 0.105.5.

## 0.24.6 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.80.0 to 0.80.1.
- Update `@shivaedev/push` from 0.8.6 to 0.8.7.
- Update `@shivaedev/react` from 0.105.3 to 0.105.4.

## 0.24.5 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.1 to 0.80.0.
- Update `@shivaedev/push` from 0.8.5 to 0.8.6.
- Update `@shivaedev/react` from 0.105.2 to 0.105.3.

## 0.24.4 - 2026-12-31

### Changed

- Update `@shivaedev/identity` from 0.79.0 to 0.79.1.
- Update `@shivaedev/push` from 0.8.4 to 0.8.5.
- Update `@shivaedev/react` from 0.105.1 to 0.105.2.

## 0.24.3 - 2026-12-31

### Changed

- Update `@shivaedev/command` from 0.4.1 to 0.4.2.
- Update `@shivaedev/contract` from 0.84.1 to 0.84.2.
- Update `@shivaedev/environment` from 0.4.0 to 0.4.1.
- Update `@shivaedev/errors` from 0.26.0 to 0.26.1.
- Update `@shivaedev/http` from 0.26.1 to 0.26.2.
- Update `@shivaedev/identity` from 0.78.1 to 0.79.0.
- Update `@shivaedev/push` from 0.8.3 to 0.8.4.
- Update `@shivaedev/react` from 0.105.0 to 0.105.1.

## 0.24.2 - 2026-12-31

### Changed

- Update `@shivaedev/contract` from 0.84.0 to 0.84.1.
- Update `@shivaedev/identity` from 0.78.0 to 0.78.1.
- Update `@shivaedev/push` from 0.8.2 to 0.8.3.
- Update `@shivaedev/react` from 0.104.1 to 0.105.0.

## 0.24.1 - 2026-12-31

### Fixed

- The `@capgo/capacitor-updater` peer moves from 9.1.8 to 9.1.9, which no longer puts scripts into the page from native code on the iPhone or inspects its own objects at run time. Its maker changed this because apps were rejected under App Store rule 2.5.2. Install `@capgo/capacitor-updater@9.1.9` and make a new store build with `release ios`, or run `sync` first if you build in Xcode yourself.

## 0.24.0 - 2026-12-31

### Added

- `NotificationRow` is the row of one kind of news for a list of your own, and `NotificationSettingsRow` opens the phone's settings for the app's notifications. Opening them needs a new store release.
- Android's settings list every kind of news once the person allows notifications, and no longer only after its first message. It needs a new store release.

### Breaking

- On Android, `NotificationSection` leaves the sound to the phone's settings, which it opens. It has a switch only for a kind that starts off or that the person chose in the app. A story of an Android phone that chose in a kind's list turns its switch instead.
- A kind that somebody set to "Silent" on an Android phone rings there again after the next store release. They silence it in the phone's settings.

## 0.23.0 - 2026-12-31

### Added

- A button of the `push` part with `reply` takes a typed answer right in the notification. It needs a new store release.
- `sounds` of the `push` part names the app's own sounds, WAV files that both phones play. They need a new store release.

### Breaking

- `NotificationSection` lets a person choose "With sound", "Silent" or "Off" for each kind of news. A test that pressed the switch of a kind selects in the list of that name instead. A kind with `urgency: "quiet"` keeps its switch.
- An app with the `push` part asks Apple for one more right. Before the next `release ios`, tick **Time Sensitive Notifications** on the app's own App ID. An `ios.entitlements` of your own that names `com.apple.developer.usernotifications.time-sensitive` goes away.

## 0.22.0 - 2026-12-31

### Added

- An iPhone puts the notifications of each kind of news into a stack of its own, after the same store release.

### Breaking

- An app with the `push` part has one more extension on the iPhone. Before the next `release ios`, register an App ID with `.standing` behind your `id`, and turn on **Broadcast Capability** under Push Notifications of the app's own App ID. [Set push up once](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/notifications.md#set-push-up-once) has the steps.

## 0.21.0 - 2026-12-30

### Added

- Android shows the `chip` of a message that stays beside the camera, on phones from Android 16 on whose maker allows it. This needs a store release.

### Changed

- Android's settings list each kind of news under its own label, with its own sound and vibration. What a person set for the one channel before does not carry over, and that channel remains for messages that the phone could not open. This needs a store release.

### Fixed

- Keep the tabs at the side of an open folding iPhone. `@capgo/capacitor-native-navigation` 9.2.3 no longer arranges that by itself, to stay within App Store rule 2.5.2, so the generated project now does. Run `sync` after the update.

## 0.20.5 - 2026-12-28

### Changed

- Update `@shivaedev/identity` from 0.76.2 to 0.77.0.
- Update `@shivaedev/push` from 0.5.3 to 0.5.4.
- Update `@shivaedev/react` from 0.103.1 to 0.103.2.

## 0.20.4 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.
- Update `@shivaedev/identity` from 0.76.1 to 0.76.2.
- Update `@shivaedev/push` from 0.5.2 to 0.5.3.
- Update `@shivaedev/react` from 0.103.0 to 0.103.1.

## 0.20.3 - 2026-12-26

### Changed

- Update `@shivaedev/contract` from 0.81.1 to 0.82.0.
- Update `@shivaedev/identity` from 0.76.0 to 0.76.1.
- Update `@shivaedev/push` from 0.5.1 to 0.5.2.
- Update `@shivaedev/react` from 0.102.1 to 0.103.0.

## 0.20.2 - 2026-12-25

### Changed

- Update `@shivaedev/react` from 0.102.0 to 0.102.1.

## 0.20.1 - 2026-12-25

### Changed

- Update `@shivaedev/contract` from 0.81.0 to 0.81.1.
- Update `@shivaedev/identity` from 0.75.0 to 0.76.0.
- Update `@shivaedev/push` from 0.5.0 to 0.5.1.
- Update `@shivaedev/react` from 0.101.0 to 0.102.0.

## 0.20.0 - 2026-12-25

### Added

- `NotificationSection` draws the switches for the kinds of news, and `useNotificationOffer` lets a screen offer one kind once.

### Changed

- `shivaedev-native sync` links the plugins and the page into the projects on every run, also when nothing changed. It says `written` for each project, never `current`.
- `shivaedev-native updates build` gives every release the time at which it was built. It no longer takes over the time of a release that an earlier build left in `dist-updates/`.
- When the installed Capacitor does not fit, `sync` also names the version that this package is made for.

## 0.19.0 - 2026-12-25

### Fixed

- On an iPhone, the `storeUpdates` part offers a newer version of an app that is not sold in the United States. It asks the App Store of the country in the phone's language setting.

### Breaking

- `NoticeHost` offers what the `storeUpdates` part finds in the store, in the notice for a new version. An app with `updates` as well no longer offers the same store build twice. `storeUpdate` and `updateFromStore` from `client/storeUpdate.ts` are gone: delete the component that showed them.

## 0.18.8 - 2026-12-25

### Changed

- Update `@shivaedev/contract` from 0.79.2 to 0.80.0.
- Update `@shivaedev/identity` from 0.72.4 to 0.73.0.
- Update `@shivaedev/push` from 0.4.7 to 0.4.8.
- Update `@shivaedev/react` from 0.98.0 to 0.99.0.

## 0.18.7 - 2026-12-25

### Changed

- Update `@shivaedev/contract` from 0.79.1 to 0.79.2.
- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/http` from 0.23.0 to 0.24.0.
- Update `@shivaedev/identity` from 0.72.3 to 0.72.4.
- Update `@shivaedev/push` from 0.4.6 to 0.4.7.
- Update `@shivaedev/react` from 0.97.0 to 0.98.0.

## 0.18.6 - 2026-12-25

### Changed

- Update `@shivaedev/push` from 0.4.5 to 0.4.6.
- Update `@shivaedev/react` from 0.96.0 to 0.97.0.

## 0.18.5 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.2 to 0.72.3.
- Update `@shivaedev/push` from 0.4.4 to 0.4.5.
- Update `@shivaedev/react` from 0.95.0 to 0.96.0.

## 0.18.4 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.1 to 0.72.2.
- Update `@shivaedev/push` from 0.4.3 to 0.4.4.
- Update `@shivaedev/react` from 0.94.1 to 0.95.0.

## 0.18.3 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.72.0 to 0.72.1.
- Update `@shivaedev/push` from 0.4.2 to 0.4.3.
- Update `@shivaedev/react` from 0.94.0 to 0.94.1.

## 0.18.2 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.71.3 to 0.72.0.
- Update `@shivaedev/push` from 0.4.1 to 0.4.2.
- Update `@shivaedev/react` from 0.93.2 to 0.94.0.

## 0.18.1 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.
- Update `@shivaedev/identity` from 0.71.2 to 0.71.3.
- Update `@shivaedev/push` from 0.4.0 to 0.4.1.
- Update `@shivaedev/react` from 0.93.1 to 0.93.2.

## 0.18.0 - 2026-12-24

### Added

- `safe-area.css` keeps the area behind the phone's status bar in the background color of `<body>`, so a page no longer scrolls through under the clock. Delete your own `body::before` for this. A screen that fills the phone in another color needs a `z-index` of at least 20, and a header sticks to `top-(--safe-top)`.

## 0.17.0 - 2026-12-24

### Added

- `phonesModule` from `@shivaedev/native/client/phonesModule.ts`, listed in your client modules, registers the phone for whoever is signed in and forgets it when they sign out. Delete your own commands and components for this.

## 0.16.0 - 2026-12-24

### Added

- An iPhone app that is not public yet offers a newer build with "A new version is in TestFlight." and opens TestFlight. It opened an App Store page that did not exist. `newerPage` says `by: "testFlight"` then. `fakeUpdates` of the test kits takes `public: false` for such an app, and `leftFor()` says what the phone opened.
- A phone that gets no address for notifications tells the host's error log, with the reason and the build. It wrote only to the phone's own console.
- `share` and `canShare` from `@shivaedev/native/client/share.ts` open the phone's own share sheet, also on Android, whose WebView has no `navigator.share`, and the browser's on the web. A person who closes the sheet causes no failure. Android needs a new store build. Until a phone has it, `canShare()` is `false` there.

### Changed

- A host at the app's `origin` that starts without a signed update logs an error, so it is on the Errors page. Every other host still logs a warning.

### Breaking

- A story that provides `PhonePlugins` itself gives its `app` a `getInfo`, and `UpdatePlugins` has no `app` any more. `installedPhone` and `fakePhone` do this for you.

## 0.15.14 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.69.0 to 0.70.0.
- Update `@shivaedev/push` from 0.2.9 to 0.2.10.

## 0.15.13 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.77.0 to 0.77.1.
- Update `@shivaedev/identity` from 0.68.0 to 0.69.0.

## 0.15.12 - 2026-12-24

### Fixed

- Apps built with Capacitor 9 install a new page from your host again. Their updater refused every one, so the offer to restart never came. Upgrade and deploy the host; the installed apps need no store build.

## 0.15.11 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.67.1 to 0.68.0.

## 0.15.10 - 2026-12-24

### Changed

- Update `@shivaedev/contract` from 0.76.0 to 0.77.0.
- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.
- Update `@shivaedev/identity` from 0.67.0 to 0.67.1.
- Update `@shivaedev/push` from 0.2.8 to 0.2.9.

## 0.15.9 - 2026-12-24

### Changed

- Update `@shivaedev/identity` from 0.66.0 to 0.67.0.

## 0.15.8 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.65.0 to 0.66.0.
- Update `@shivaedev/push` from 0.2.7 to 0.2.8.

## 0.15.7 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.3 to 0.76.0.
- Update `@shivaedev/identity` from 0.64.3 to 0.65.0.
- Update `@shivaedev/push` from 0.2.6 to 0.2.7.

## 0.15.6 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.2 to 0.75.3.
- Update `@shivaedev/identity` from 0.64.2 to 0.64.3.
- Update `@shivaedev/push` from 0.2.5 to 0.2.6.

## 0.15.5 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.1 to 0.75.2.
- Update `@shivaedev/identity` from 0.64.1 to 0.64.2.
- Update `@shivaedev/push` from 0.2.4 to 0.2.5.

## 0.15.4 - 2026-12-23

### Fixed

- A release for Android opens again when a plugin brings WorkManager, as the one behind the `updates` part does. Since Capacitor 9 such an app closed as it opened, and only the release build did.

## 0.15.3 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.75.0 to 0.75.1.
- Update `@shivaedev/identity` from 0.64.0 to 0.64.1.
- Update `@shivaedev/push` from 0.2.3 to 0.2.4.

## 0.15.2 - 2026-12-23

### Changed

- Update `@shivaedev/contract` from 0.74.0 to 0.75.0.
- Update `@shivaedev/identity` from 0.63.1 to 0.64.0.
- Update `@shivaedev/push` from 0.2.2 to 0.2.3.

## 0.15.1 - 2026-12-23

### Changed

- Update `@shivaedev/identity` from 0.63.0 to 0.63.1.

## 0.15.0 - 2026-12-23

### Changed

- An Android phone stays silent when a notification that the person has already answered is delivered a second time.
- A phone no longer refuses a page update because its date is more than a day ahead of the phone's clock. The signature, the app, the host and the channel still decide whether an update is taken.

### Fixed

- The notes for Capacitor 9 named two of the four `overrides` that an app needs, so `pnpm peers check` still failed. Add `"@aparajita/capacitor-secure-storage>@capacitor/android"` and `"@aparajita/capacitor-secure-storage>@capacitor/ios"` with 9.2.0 beside the lines for `@capacitor/app` and `@capacitor/core`. The README shows all four.

### Breaking

- `startNative` and the parts of the phone app fail with one error, `NativeFailed` from `@shivaedev/native/client/NativeFailed.ts`. It takes the place of `NativeStartFailed`, `PageUpdateFailed`, `PushFailed` and `StoreUpdateFailed`, whose modules are gone. Catch the tag `"NativeFailed"` around `startNative`; `cause` and `message` stay as they were.
- `pageUpdate` and `takePageUpdate` are gone. Delete the bar that you drew from them; `NoticeHost` offers the new page.

## 0.14.0 - 2026-12-23

### Added

- A page update names the Capacitor it was built with. An installed app with an older one, the store builds with Capacitor 8 included, keeps its page and shows `tooOld`. You do not raise `minimumBuild` for it. Release the store build with Capacitor 9 before you deploy the site.
- `ios: { widgets: "native/widgets" }` puts the Swift widgets of that folder on an iPhone's home screen and lock screen. `sync` makes the target, which shares the app's Keychain, and `release` signs and checks it. Register an App ID with `.widgets` behind your `id` first. Widgets has the steps for both phones.

### Changed

- An iPhone gives a light touch when the person switches tabs in the `tabBar` part, and Android release builds are smaller, because they leave out unused code.

### Breaking

- The phone app runs on Capacitor 9. Install `@capacitor/android`, `@capacitor/cli`, `@capacitor/core` and `@capacitor/ios` 9.2.0 and `@capacitor/app` 9.0.2, and for the parts you use `@capacitor/haptics` 9.0.0, `@capacitor/push-notifications` 9.0.2, `@capawesome/capacitor-app-update` 9.0.0, `@capgo/capacitor-native-navigation` 9.2.2 and `@capgo/capacitor-updater` 9.1.4. `@aparajita/capacitor-secure-storage` stays at 8.0.1. Then run `pnpm shivaedev-native sync`. The app still runs on Android 8 and iOS 16.4. The change reaches phones with your next store build.
- Building for iOS needs Xcode 27, and building for Android needs the SDK platform `android-37.0`. A JDK from 21 to 27 works.
- Two lines under `overrides` in `pnpm-workspace.yaml` keep one copy of Capacitor in the app, because the storage plugin still asks for Capacitor 8: `"@aparajita/capacitor-secure-storage>@capacitor/app": 9.0.2` and `"@aparajita/capacitor-secure-storage>@capacitor/core": 9.2.0`. It works without them.
- `sync` points the `Package.swift` of a native plugin of your own at the app's Capacitor. Commit that change once.
- A page update no longer waits for text in a form, because the text is there again after the restart. `waitsFor` is `"saving"` or `"nothing"`; delete the words for `"typing"`. Text kept outside `useEditor` and `useCreate` is lost in a restart.

## 0.13.0 - 2026-12-22

### Added

- A page update waits while a command runs, so a restart no longer hides whether a change was saved.

### Changed

- an Android app always replaces a notification by its message id and no longer reads a collapse id from the sealed message.

### Breaking

- The `@capgo/capacitor-updater` peer moves from 8.54.3 to 8.54.4. Install `@capgo/capacitor-updater@8.54.4`. A page update that was cut off when the app closed no longer stays on the phone. The fix reaches phones with your next store build.
- `useUnsavedWork` is gone. A page update waits by itself while a form on the screen holds unsaved changes. Delete `useUnsavedWork(form.dirty)`, and move text that you keep in `useState` into a form. A form in a closed dialog that stays in the page counts too, so discard its text when the dialog closes. An app that called the hook while a command runs deletes that call too, because a running command holds the update by itself.
- When `pageUpdate` is `ready`, it says `waitsFor: "nothing" | "typing" | "saving"`. Show the restart button when `waitsFor` is `"nothing"`. `"typing"` means that a form holds unsaved text, and `"saving"` that a command has no answer yet.

## 0.12.5 - 2026-12-22

### Changed

- `shivaedev-native release` no longer refuses a project left over from `sync --host` or live reload. It makes the project again from the declaration and still refuses a signed file that loads its page from a development host.
- `release android` finds the Android SDK through `ANDROID_HOME` or `sdk.dir` in `android/local.properties`, and no longer reads `ANDROID_SDK_ROOT`, which Google deprecated.

## 0.12.4 - 2026-12-22

### Changed

- `release` names every independent problem before the build in one answer. It stopped at the first problem of the upload key, the App Store Connect key, Google Play and the served update.
- `release` leaves to the stores and their tools what they refuse themselves: a build number above 2100000000, an upload key that is too short or ends too early, an example's id or team, and a signed file made for debugging. `APPLE_TEAM_ID` counts only when the declaration has no `association.appleTeam`.

## 0.12.3 - 2026-12-22

### Changed

- Update `@shivaedev/identity` from 0.58.0 to 0.59.0.

## 0.12.2 - 2026-12-22

### Fixed

- The log says why it refuses a release that is dated more than a day ahead. The reason used to be empty.

## 0.12.1 - 2026-12-22

### Changed

- Update `@shivaedev/contract` from 0.69.2 to 0.70.0.
- Update `@shivaedev/identity` from 0.57.0 to 0.57.1.
- Update `@shivaedev/push` from 0.1.1 to 0.1.2.

## 0.12.0 - 2026-12-22

### Breaking

- The `@capgo/capacitor-updater` peer moves from 8.54.0 to 8.54.3. Install `@capgo/capacitor-updater@8.54.3`. Its native half reaches phones with your next store build.

## 0.11.0 - 2026-12-22

### Added

- an app can have an optional `push` part, the phone's side of `@shivaedev/push`. The declaration names a channel and sets of buttons in `parts.push`, and `sync` generates the native code that opens sealed messages on both phones, draws their buttons and answers the host in the background without loading the page. `askForPush` and `pushPermission` from `client/pushPermission.ts` ask the person when the app calls for it and give the registration for the host. Android needs the variable `GOOGLE_SERVICES_FILE`, and `release` refuses a signed app that lacks what push needs. The README lists the setup at Firebase and Apple.

## 0.10.8 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.
- Update `@shivaedev/identity` from 0.56.0 to 0.56.1.

## 0.10.7 - 2026-12-21

### Changed

- Update `@shivaedev/contract` from 0.69.0 to 0.69.1.
- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/http` from 0.16.3 to 0.17.0.
- Update `@shivaedev/identity` from 0.55.8 to 0.56.0.

## 0.10.6 - 2026-12-16

### Changed

- Update `@shivaedev/identity` from 0.55.7 to 0.55.8.

## 0.10.5 - 2026-12-15

### Changed

- Update `@shivaedev/contract` from 0.68.0 to 0.69.0.
- Update `@shivaedev/identity` from 0.55.6 to 0.55.7.

## 0.10.4 - 2026-12-15

### Fixed

- a restart into a page update reopens the screen the person is on when they restart. Until now it reopened the one on screen when the download had finished.
- back after a restart into a page update goes to the screen before. Until now the first back showed the same screen again, and on Android the next one left the app.
- a page that loads again by itself and starts a waiting update stays on its own screen. Until now it went to the one on which the person had last left the app, or to the link that had launched it.

## 0.10.3 - 2026-12-15

### Changed

- a tap on the selected tab of the `tabBar` part calls `onSelect` with that tab, on Android and on iOS, so it leads from a screen below the tab back to the tab's own. An app that navigates with its router changes nothing; one that adds a page to the history in `onSelect` by itself has to leave that out when the tab's own screen is open. Run `shivaedev-native sync` to regenerate the Android project; until then Android calls nothing for that tap.

### Fixed

- the phone's page never zooms, so an iPhone no longer stays zoomed in after the person touches a field whose text is smaller than 16 pixels. `sync` and `updates build` give the page a viewport whose scale is always 1, whatever `index.html` says, so a page update brings this to installed apps as well. The website keeps its own viewport and the browser's zoom.

## 0.10.2 - 2026-12-15

### Fixed

- from iOS 26 on, the phone's tab bar takes the page's theme instead of the phone's, so a dark page on a phone in light mode gets dark glass and readable tabs, and the other way round. It follows the page when it switches theme, and the page's `prefers-color-scheme` keeps telling the phone's. Run `shivaedev-native sync` to regenerate the iOS project; until then the bar keeps the phone's theme.
- a page update of the `updates` part reopens the route the person was on, with its path, query and hash, instead of the app's start page: after `takePageUpdate` the route on screen, and for an update that starts with the app the route on screen when the person last left it. A link that opens the app still goes to its own screen, and a start without an update opens the start page as before.

## 0.10.1 - 2026-12-15

### Changed

- The README sets up page updates by signing them in the host's own build: `NATIVE_UPDATE_KEY` is a secret variable of the host, and its build command runs `pnpm build && pnpm exec shivaedev-native updates build`, so `dist-updates/` ships with the deployed site beside `dist/`. A separate build that alone holds the key stays an option. `updates keys` and the refusal of `release` for a host without an update name the build for production instead of a separate build.

### Fixed

- On Android, back on a page that a link opened while the app ran goes to the page before it. Android's WebView counts no page that the app left without a tap, so back used to leave the app there; it now also asks the page's own history.

## 0.10.0 - 2026-12-15

### Added

- The declaration takes an optional `ios` key with the `purposes` and `entitlements` that the app's own native plugins need. `sync` writes them into `Info.plist` and `App.entitlements`, and `release` accepts exactly those purpose strings and checks those entitlements in the signed app. An app that declares none gets the same projects as before.

## 0.9.1 - 2026-12-15

### Fixed

- The `updates` part remembers a rolled-back page by the checksum of its archive instead of the plugin's label, so a script that starts a broken page under the version of the host's update can no longer make the phone refuse that update.

## 0.9.0 - 2026-12-15

### Added

- The `updates` part brings a newer page from the host to installed phone apps without a store release. The declaration names `parts.updates` with its public key, an RSA key of 2048 bits, and the first store builds that take updates. `shivaedev-native updates keys <file>` makes the key pair, `shivaedev-native updates build` signs and seals the page into `dist-updates/`, and `nativeUpdates(app)` serves it from the host. On the phone, `pageUpdate` and `takePageUpdate` from `client/pageUpdate.ts` tell the screens where the update is, and `useUnsavedWork` keeps it from restarting the page while something is unsaved. The page refuses a release that the key did not sign, one for another app, host or channel, one dated more than a day ahead and one older than its page, and the plugin's native code installs only an archive that the key sealed. The phone finds the update it holds by the checksum of its archive, never by its label, and a waiting update starts only while the host still names it. An update that does not start is rolled back, and the host's error log hears of it.
- `release` refuses a build below `parts.updates.minimumBuild`, a host that serves no update, an update that the declared key did not sign, and a signed file whose updater plugin has any setting other than those the part writes.

## 0.8.1 - 2026-12-15

### Fixed

- `release android --dry-run` works without `PLAY_SERVICE_ACCOUNT_FILE`, as an app's first upload by hand needs. It then asks Google Play nothing and says which checks it skipped. A release without `--dry-run` still needs the variable.
- The Android release compares the bundle's verified links and its `asset_statements` entry with the declaration's `association`, and does not upload a bundle that differs.
- A key file that the user may not read stops the release with the usual refusal, which begins with "Nothing was built or uploaded", instead of a bare file error.
- The README loads the settings file in the terminal instead of in a `package.json` script, so its path stays out of the repository. It says when to deploy the site for each system, how to try a signed bundle on a phone with `bundletool`, and every step and flag of a release built by hand.

## 0.8.0 - 2026-12-15

### Added

- `parts.tabBar` takes `badge` and `badgeText` for each theme, the colors of a badge and of the number in it. Without them a badge is red with a white number on both systems.

### Changed

- `badge: true` is a small dot beside the icon instead of a disc over it, as long as no tab of the bar shows a number.
- On Android the tab bar is gone at once when a dialog or a screen without tabs opens, instead of sliding away over it.

### Fixed

- On iOS 26 and later the page and an opening dialog no longer jump by the height of the tab bar when a dialog hides the bar or lets it return. Run `sync` to get it. `--safe-bottom` no longer includes the bar there, so content above the bar needs `--safe-bar-bottom`: with `--safe-bottom` its last 49 points lie under the bar.

## 0.7.0 - 2026-12-14

### Added

- `shivaedev-native release android|ios --build 8 --version 1.2.0` builds the app from a clean checkout, signs it with your keys, compares the signed file with the declaration and uploads it to the testers of Google Play's internal testing or of TestFlight. It lists everything that is missing before it builds, asks the store for the highest build number, and says after a failure whether the store may have the build. It names no other track. `--dry-run` stops before the upload and leaves the signed file. The README leads from no store account to the first build on each store.

## 0.6.0 - 2026-12-14

### Added

- `shivaedev-native sync --host http://localhost:3000` makes a development build that signs in to a server on your computer and gets its live updates. It is named `Dev <name>`, reaches only `localhost` without encryption, and neither Gradle nor Xcode builds a release of it. `sync` without `--host` returns to the declared origin.

### Changed

- `sync` prints `pnpm add --save-catalog` in an application that keeps its versions in a pnpm catalog.
- No build of a phone app writes to the device log what the page and its plugins say to each other, because the login is part of it.

### Fixed

- The area behind the system bars and the keyboard has the page's own background once the page is there, and follows its theme, instead of keeping the launch screen's color. On Android the launch screen stays until the page has said its color. Run `sync` to get it.

## 0.5.0 - 2026-12-14

### Added

- The optional part `tabBar` lets the phone draw the app's tabs. The declaration names its colors for the dark and the light theme, and `TabBar` from `@shivaedev/native/client/TabBar.ts` stands around the page's own tabs, which show on the web, in an app without the part and when the phone's bar does not answer. The bar follows the route and the theme, carries badges, and hides behind dialogs, above Android's keyboard and on screens without it. It needs `@capgo/capacitor-native-navigation` and `react`, which are optional peers.
- `safe-area.css` defines `--safe-bar-bottom`, the larger of `--safe-bottom` and the phone's tab bar.

### Fixed

- A login that the phone refuses to read is asked for again for three seconds before the app gives it up. A phone whose key storage was busy for more than a quarter of a second lost a good login.
- Back no longer stops at a closed dialog or drawer that stays in the page and is `inert`.

## 0.4.0 - 2026-12-14

### Added

- `parts` in the declaration names the optional parts an app ships, `haptics` and `storeUpdates`. The phone's entry hands the same parts to `startNative(app, render, { haptics, storeUpdates })`, and a call with the parts written directly in it compiles only when both agree. A part that is left out adds no code, plugin or permission. `shivaedev-native sync` prints the command for a missing plugin and refuses the plugin of a part that is not declared.
- `lightTap()` from `@shivaedev/native/client/lightTap.ts` gives a light tap in an app with the `haptics` part and does nothing elsewhere.
- `storeUpdate` and `updateFromStore` from `@shivaedev/native/client/storeUpdate.ts` offer the newer version that the store holds in an app with the `storeUpdates` part. On Android it downloads inside the app and installs with a restart; on iOS the App Store page opens.

### Breaking

- `defineNativeApp` returns a type that knows the declared parts, and it and `startNative` no longer accept a value annotated as `NativeApp`. Remove the annotation and pass the declaration as `defineNativeApp` returned it.

## 0.3.0 - 2026-12-14

### Added

- `startNative(app, render)` from `@shivaedev/native/client/startNative.ts` starts the application in the installed app. It names the host, keeps the login in the phone's secure storage, rechecks the session and live data when the person returns, opens the links the declaration names, answers Android's back gesture and gives the system bars the page's theme. A failed start is a typed `NativeStartFailed`.
- `@shivaedev/native/safe-area.css` defines `--safe-top`, `--safe-right`, `--safe-bottom` and `--safe-left`.

### Changed

- The iOS project's deployment target is 16.4 instead of 15.0, the first iOS whose WebView can parse the page.

## 0.2.0 - 2026-12-14

### Added

- `shivaedev-native sync [android|ios]` writes the app's `android/` and `ios/` projects and its `capacitor.config.json` from the declaration in `src/nativeApp.ts`, and adds them to `.gitignore`. It refuses a folder it did not make and a Capacitor template it does not know. Capacitor, its plugins and the Effect platform packages are optional peers that only the command needs.
- `appScheme: true` in the declaration gives the app a link scheme made from its id.

### Breaking

- The declaration requires what the projects are made from: `name`, `icon`, `mark`, `background` and `collects`. Add them to your `defineNativeApp` call.
- `defineNativeApp` refuses an id that contains a word of the Java language, such as `com.example.native`, because Android cannot compile it, and a link that contains `%`, because Android and iOS compare such a path differently. Choose another id or path.

## 0.1.0 - 2026-12-14

### Added

- a new package for the phone app that wraps a web application. `defineNativeApp` from `@shivaedev/native/defineNativeApp.ts` checks one declaration of the app's id, host and optional association with the site. `nativeOrigins(app)` returns the two origins the app's page calls from, for `defineAuth`. `nativeAssociation(app)` is a Layer of routes that serves `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`. The package does not create the Android or iOS project.
