---
"@shivaedev/native": minor
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/native`: `startNative` and the parts of the phone app fail with one error, `NativeFailed` from `@shivaedev/native/client/NativeFailed.ts`. It takes the place of `NativeStartFailed`, `PageUpdateFailed`, `PushFailed` and `StoreUpdateFailed`, whose modules are gone. Catch the tag `"NativeFailed"` around `startNative`; `cause` and `message` stay as they were.

### Changed

- `@shivaedev/native`: An Android phone stays silent when a notification that the person has already answered is delivered a second time.
- `@shivaedev/test-kits`: `opens()` of an installed phone fails with native's `NativeFailed`.
