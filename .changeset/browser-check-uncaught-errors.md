---
"@shivaedev/browser-check": minor
---

### Added

- `BrowserPage.uncaughtErrors` lists, in order, the message of every error the page's scripts threw and nothing caught since the page opened. A check can fail on a page that throws while it still renders, such as a hydration mismatch. An error a script only logs is not on the list.
