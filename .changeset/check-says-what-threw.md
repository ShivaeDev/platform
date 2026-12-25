---
"@shivaedev/browser-check": minor
---

### Added

- The check prints every error that a page's scripts threw, with the page and its size, such as `http://127.0.0.1:5173/account (phone) threw: …`. An empty picture no longer sends you to the browser's console.

### Breaking

- `BrowserSession.newPage` needs its `Look`, and `BrowserPage.uncaughtErrors` gives the errors since it was last read. The command itself is unchanged.

### Fixed

- A page without the text of `--text` fails with the page and the text it does not show, instead of `Timeout 5000ms exceeded`.
