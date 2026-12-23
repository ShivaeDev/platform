---
"@shivaedev/quality": patch
---

### Changed

- `quality fix` no longer applies repairs that can change what the code does, such as turning `hash | 0` into `Math.trunc(hash)` or deleting a default value. Those findings now wait for a person.
