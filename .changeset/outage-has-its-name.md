---
"@shivaedev/server": patch
---

### Fixed

- A page that opens while the session store is down gets `AuthUnavailable` as the answer to its calls. Its socket used to be refused before the first call, which left the page with a connection error that named no reason.
