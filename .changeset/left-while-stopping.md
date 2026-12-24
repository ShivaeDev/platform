---
"@shivaedev/identity": patch
---

### Fixed

- A page that asks for its session while the server stops no longer leaves an `INTERNAL_SERVER_ERROR` with "Pinned connection was released" in the log. In an app's stories this made a screen story fail by chance.
