---
"@shivaedev/test-kits": patch
---

### Fixed

- `fakeUpdates(...).pending` stays busy while the app refuses a forged update, until the app's report leaves for the host, so a story that settles no longer reads the reports too early on a busy machine.
