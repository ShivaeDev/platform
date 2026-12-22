---
"@shivaedev/server": patch
---

### Fixed

- A page that opens while the session store is down gets `AuthUnavailable` as the answer to its calls. Its socket used to be refused before the first call, which left the page with a connection error that named no reason. In the same way, a page at an address that the session policy does not trust gets `Forbidden` with its reason as the answer to each call and live view, instead of a refused socket.
