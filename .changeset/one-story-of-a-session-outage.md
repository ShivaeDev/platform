---
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: while the session store is down, an error that a page reports is refused with 503, where it was logged without the person's id. `/` waits for the answer of a slow session store, where it showed the app after one second.
