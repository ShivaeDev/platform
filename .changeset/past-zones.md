---
"@shivaedev/identity": minor
---

### Added

- A changed time zone counts from the next day, and no finished day moves. `AccountPreferencesStore.set` and the `set` command remember the zone that somebody leaves, and `AccountClock` picks the zone of each day; `logicalDay`, `dayRange` and `days` are called as before. `get` also returns `pastZones`, a list of `{ until, zone }` with the oldest first. A copy of a person's data holds these zones, and they go with the account.
- `accountDays(preferences, dayStart)` from `@shivaedev/identity/accountDays.ts` gives a page the same days as the server, with `dayOfMoment`, `boundsOfDay` and `zoneOfDay`. `zoneOfMoment(preferences, moment)` gives the zone for the time beside an entry, and `PastZone` is the schema of one past zone.

### Breaking

- An app that registers `accountPreferencesStore` needs one more table, also when nobody changes a time zone, because every read of the preferences asks for the past zones. Add a migration with the next free number that runs `pastZonesMigration` from `@shivaedev/identity/server/pastZonesMigration.ts`, such as `0008_past_zones.ts` with `export { pastZonesMigration as default } from "@shivaedev/identity/server/pastZonesMigration.ts";`. Existing rows and days stay as they are. An app without account preferences changes nothing.
