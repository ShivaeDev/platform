---
"@shivaedev/native": patch
---

### Changed

- `shivaedev-native release` no longer refuses a project left over from `sync --host` or live reload. It makes the project again from the declaration and still refuses a signed file that loads its page from a development host.
- `release android` finds the Android SDK through `ANDROID_HOME` or `sdk.dir` in `android/local.properties`, and no longer reads `ANDROID_SDK_ROOT`, which Google deprecated.
