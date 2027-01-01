---
"@shivaedev/client": patch
---

### Fixed

- `startGuest()` no longer asks the server when somebody is signed in already. An app that calls it before every save used up the five guests that one address may start in an hour, and then the save failed.
