---
"@shivaedev/test-kits": patch
---

### Fixed

- A screen story waits until a dialog has closed and the focus has found its new place. Both take some frames, and a story on a fast page could read the page before them. A page has now also noticed a lost connection by the time the story goes on, so what is sent after it fails with "Could not reach …" instead of "The connection broke before the answer came."
