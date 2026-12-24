---
"@shivaedev/http": minor
---

### Added

- `reportRefusedKey(client, { service, setting })` from `reportRefusedKey.ts` logs an error when an outside service answers your app's own key with 401, 402 or 403, and names the service and the setting to renew. Every call still ends as before.
