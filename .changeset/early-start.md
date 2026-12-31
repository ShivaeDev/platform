---
"@shivaedev/contract": patch
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: The app's page asks who is signed in and opens its live connection while its code still loads, so a signed-in person's first visit shows its data two round trips earlier.
- `@shivaedev/contract`: A client takes over the connection that the page has already opened.
