---
"@shivaedev/test-kits": minor
---

### Breaking

- `fakeUpdates` no longer has `pageScriptInstalls`. Delete the story that called it: the updates part promises nothing about a script that already runs in the page.
