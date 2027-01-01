---
"@shivaedev/form": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/form`: On Effect UI, a control of your own for a list of objects keeps its `value` while the schema refuses something in it. It got `undefined`, so the rows disappeared while somebody typed.
- `@shivaedev/kit`: The `value` of a list row stays on the right when the words beside it are long. It dropped below them, so a column of amounts no longer lined up.
