---
"@shivaedev/contract": patch
---

### Fixed

- `@shivaedev/contract`: a page no longer stays empty in Safari's engine when somebody opens it right after another page of the app. The page before could be stopped while it stored its answers, and then it locked them for every page after it. The same lock could hold back files kept with a draft.
