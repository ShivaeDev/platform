---
"@shivaedev/quality": patch
---

### Changed

- A loop may end with an `if` that holds one or two statements. Only a longer `if` has to become an early `continue`, so `quality fix` no longer turns `if (price < best) { … }` into `if (!(price < best)) { continue; }` to save one level of nesting.
