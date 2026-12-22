---
"@shivaedev/errors": patch
---

### Fixed

- `@shivaedev/errors`: `redactBrowserText` and `redactText` read a text once, however many quotes or PostgreSQL phrases it holds. Before, a crafted browser error report of 16 KB kept the server's thread busy for about a quarter of a second. A quote that nothing closes is now masked to the end of the text.
