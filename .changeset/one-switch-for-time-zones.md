---
"@shivaedev/identity": minor
"@shivaedev/client": minor
"@shivaedev/account": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/identity`: An app that registers `accountPreferences()` takes each person's time zone and language from their device. Delete `accountPreferences: true` from `betterAuthMount`.
- `@shivaedev/client`: `makeAuth` sends the time zone and the language by itself and takes no `plugins`. Delete `plugins: [preferencesPlugin()]`.

### Added

- `@shivaedev/account`: `TimeZoneNote(h)` offers somebody who has moved the time zone of their device. It shows nothing while the two agree.
- `@shivaedev/test-kits`: `host.signedIn("alice", { timezone: "Asia/Tokyo" })` says where somebody lives. Without it they live by UTC, so a story that asks for a day no longer depends on the zone of the computer that runs it.
