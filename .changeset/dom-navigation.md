---
"@shivaedev/test-story": patch
---

### Fixed

- `domNavigate` asks the host for a page as a browser does, so a host that answers a navigation and a `fetch` differently sends the page or the redirect instead of JSON.
