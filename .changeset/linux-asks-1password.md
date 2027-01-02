---
"@shivaedev/native": minor
---

### Added

- `@shivaedev/native`: `release android` runs on Linux when `ANDROID_SIGNING_PASSWORD_REFERENCE` names where 1Password has the password of the upload key. A Mac still reads it from its Keychain.

### Breaking

- `@shivaedev/native`: A release build that you start with Gradle or Android Studio stops. Make it with `shivaedev-native release android --dry-run`.
