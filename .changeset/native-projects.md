---
"@shivaedev/native": minor
---

### Added

- `shivaedev-native sync [android|ios]` writes the app's `android/` and `ios/` projects and its `capacitor.config.json` from the declaration in `src/nativeApp.ts`, and adds them to `.gitignore`. It refuses a folder it did not make and a Capacitor template it does not know. Capacitor, its plugins and the Effect platform packages are optional peers that only the command needs.
- `appScheme: true` in the declaration gives the app a link scheme made from its id.

### Breaking

- The declaration requires what the projects are made from: `name`, `icon`, `mark`, `background` and `collects`. Add them to your `defineNativeApp` call.
- `defineNativeApp` refuses an id that contains a word of the Java language, such as `com.example.native`, because Android cannot compile it, and a link that contains `%`, because Android and iOS compare such a path differently. Choose another id or path.
