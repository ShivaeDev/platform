---
"@shivaedev/native": minor
---

### Added

- `@shivaedev/native`: `release android` runs on Linux too, for example for an agent in the cloud.

### Breaking

- `@shivaedev/native`: The password of the Android upload key lies in a file beside its keystore instead of in the Mac's Keychain. The file has the keystore's name and ends in `.password`: `~/keys/notes-upload.password` belongs to `~/keys/notes-upload.jks`. Write it once with `(umask 077; security find-generic-password -s <app id>-android-upload -a <alias> -w > ~/keys/notes-upload.password)` and run `sync`.
