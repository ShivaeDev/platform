---
"@shivaedev/native": minor
---

### Breaking

- `@shivaedev/native`: `release android` reads the password of the upload key from the Mac's Keychain again, from the same entry as before 0.27: service `<app id>-android-upload`, with the key's alias as the account. Run `sync`, and delete the `.password` file beside your keystore if you wrote one. A release for Android needs a Mac again and stops on Linux.
