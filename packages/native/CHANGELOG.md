# Changelog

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
