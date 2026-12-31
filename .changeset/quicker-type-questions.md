---
"@shivaedev/quality": patch
---

### Changed

- A full lint takes about half the time in an app whose stories have large types. In tests, `effect/boundary` no longer works out the types of parameters.
- `suppressions/no-double-cast` leaves a plain assignment to a readonly field to TypeScript, which refuses it already. It still reports `Object.assign`, `Object.defineProperty` and `Reflect.set` on one.
