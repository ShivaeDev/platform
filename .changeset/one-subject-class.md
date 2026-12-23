---
"@shivaedev/contract": patch
---

### Changed

- `@shivaedev/contract`: an app whose contracts have a subject starts faster in the browser, because each contract makes one middleware for its subject instead of one per operation. An app with 142 such operations started about 0.08 s sooner on a slow phone.
