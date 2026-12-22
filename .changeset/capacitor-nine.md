---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/native`: The phone app runs on Capacitor 9. Install `@capacitor/android`, `@capacitor/cli`, `@capacitor/core` and `@capacitor/ios` 9.2.0 and `@capacitor/app` 9.0.2, and for the parts you use `@capacitor/haptics` 9.0.0, `@capacitor/push-notifications` 9.0.2, `@capawesome/capacitor-app-update` 9.0.0, `@capgo/capacitor-native-navigation` 9.2.2 and `@capgo/capacitor-updater` 9.1.3. `@aparajita/capacitor-secure-storage` stays at 8.0.1. Then run `pnpm shivaedev-native sync`. The app still runs on Android 8 and iOS 16.4. The change reaches phones with your next store build.
- `@shivaedev/native`: Building for iOS needs Xcode 27, and building for Android needs the SDK platform `android-37.0`. A JDK from 21 to 27 works.
- `@shivaedev/native`: Two lines under `overrides` in `pnpm-workspace.yaml` keep one copy of Capacitor in the app, because the storage plugin still asks for Capacitor 8: `"@aparajita/capacitor-secure-storage>@capacitor/app": 9.0.2` and `"@aparajita/capacitor-secure-storage>@capacitor/core": 9.2.0`. It works without them.
- `@shivaedev/native`: `sync` points the `Package.swift` of a native plugin of your own at the app's Capacitor. Commit that change once.
- `@shivaedev/test-kits`: The Capacitor peers move to `@capacitor/core` 9.2.0, `@capacitor/haptics` 9.0.0, `@capacitor/push-notifications` 9.0.2, `@capawesome/capacitor-app-update` 9.0.0, `@capgo/capacitor-native-navigation` 9.2.2 and `@capgo/capacitor-updater` 9.1.3. Install the ones your app uses.

### Added

- `@shivaedev/native`: A page update names the Capacitor it was built with. An installed app with an older one, the store builds with Capacitor 8 included, keeps its page and shows `tooOld`. You do not raise `minimumBuild` for it. Release the store build with Capacitor 9 before you deploy the site.
- `@shivaedev/test-kits`: `publishes` of `fakeUpdates` takes `capacitor`, the major version that the page was built with.

### Changed

- `@shivaedev/native`: An iPhone gives a light touch when the person switches tabs in the `tabBar` part, and Android release builds are smaller, because they leave out unused code.
