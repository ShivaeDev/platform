---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/native`: `parts` in the declaration names the optional parts an app ships, `haptics` and `storeUpdates`. The phone's entry hands the same parts to `startNative(app, render, { haptics, storeUpdates })`, and a call with the parts written directly in it compiles only when both agree. A part that is left out adds no code, plugin or permission. `shivaedev-native sync` prints the command for a missing plugin and refuses the plugin of a part that is not declared.
- `@shivaedev/native`: `lightTap()` from `@shivaedev/native/client/lightTap.ts` gives a light tap in an app with the `haptics` part and does nothing elsewhere.
- `@shivaedev/native`: `storeUpdate` and `updateFromStore` from `@shivaedev/native/client/storeUpdate.ts` offer the newer version that the store holds in an app with the `storeUpdates` part. On Android it downloads inside the app and installs with a restart; on iOS the App Store page opens.
- `@shivaedev/test-kits`: `fakePhone` takes `parts`, and `fakeHaptics` and `fakeStore` fake the plugins of both parts.

### Breaking

- `@shivaedev/native`: `defineNativeApp` returns a type that knows the declared parts, and it and `startNative` no longer accept a value annotated as `NativeApp`. Remove the annotation and pass the declaration as `defineNativeApp` returned it.
