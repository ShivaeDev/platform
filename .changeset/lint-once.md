---
"@shivaedev/quality": patch
---

### Changed

- A lint remembers the nearest `tsconfig.json` of each folder instead of looking for it again at every import, and a full lint computes the syntax half of `effect/boundary` once instead of twice, with the same findings.
