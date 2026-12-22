---
"@shivaedev/browser-check": minor
---

### Breaking

- `page.watchSocket` and `BrowserSocket` are gone. To check that a page shows a change made elsewhere, make the change and use `page.checkText`.
