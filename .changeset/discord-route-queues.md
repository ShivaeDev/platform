---
"@shivaedev/discord": minor
---

### Added

- `DELETE`, `GET`, `HEAD`, `PATCH` and `PUT` calls that fail with a 5xx status or a transport failure retry up to three times on an exponential, jittered backoff. `POST` is not retried.

### Changed

- `DiscordRest` runs one call at a time per route and major identifier instead of one per bot, so a slow call on one channel no longer holds up another.
