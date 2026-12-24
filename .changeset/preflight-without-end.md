---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: `webViewPreflight` takes the `fetch` it sends with as its first argument, and `preflightGrants` is no longer exported. A story that uses `installedPhone` changes nothing.

### Fixed

- `@shivaedev/test-kits`: A phone story whose `host` is the app's own origin no longer hangs with "Still busy: transport" when the page sends a request. It now says which address needs a fake.
