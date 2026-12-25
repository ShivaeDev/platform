---
"@shivaedev/identity": patch
---

### Fixed

- With `accountPreferences` on the mount, a guest's time zone and language are stored before `prepareGuest` runs. `AccountPreferencesStore` answers with them there instead of with `UTC`, so an app can make its example data in the visitor's own time. The client that starts the guest needs `preferencesPlugin()`.
