---
"@shivaedev/quality": patch
---

### Fixed

- `nesting/max-depth` gives every file that draws with Effect UI its eleven tabs, also one whose functions are handed `h` or that draws with the app's own kind of part. Until now only a file that imports `effect/ui`, `page` or `part` itself had them.
