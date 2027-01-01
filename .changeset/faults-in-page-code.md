---
"@shivaedev/client": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/client`: A page whose code breaks while it loads tells the host, so it stands among the app's errors. Code that did not come over the network stays out of them, as before.
- `@shivaedev/kit`: The README says that two rows with the same key stop the page, and what to take for a key.
