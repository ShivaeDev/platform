---
"@shivaedev/heavy-lock": patch
---

### Fixed

- A run that was killed while it took over a dead lock no longer makes every later run wait forever without a word. The next run removes the `<lock>.reclaim` folder that it left behind.
