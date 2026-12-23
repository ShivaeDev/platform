---
"@shivaedev/native": patch
"@shivaedev/test-kits": minor
---

### Changed

- `@shivaedev/native`: A phone no longer refuses a page update because its date is more than a day ahead of the phone's clock. The signature, the app, the host and the channel still decide whether an update is taken.

### Breaking

- `@shivaedev/test-kits`: `fakeUpdates` no longer forges an update that is `"dated two days ahead"`, because a phone takes it. Delete the story that used it.
