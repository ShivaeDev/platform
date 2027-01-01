---
"@shivaedev/form": patch
---

### Fixed

- On Effect UI, a control of your own for a list of objects keeps its `value` while the schema refuses something in it. It got `undefined`, so the rows disappeared while somebody typed.
