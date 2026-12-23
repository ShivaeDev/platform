---
"@shivaedev/native": patch
---

### Fixed

- A release for Android opens again when a plugin brings WorkManager, as the one behind the `updates` part does. Since Capacitor 9 such an app closed as it opened, and only the release build did.
