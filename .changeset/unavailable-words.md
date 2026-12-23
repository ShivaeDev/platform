---
"@shivaedev/identity": patch
---

### Changed

- While the session storage or the database is away, a signed-in call fails with the same words as every other outage, "The service is unavailable. Try again later." or the app's own `wording.unavailable`, instead of "Authentication is temporarily unavailable".
