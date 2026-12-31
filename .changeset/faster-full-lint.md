---
"@shivaedev/quality": patch
---

### Changed

- A full lint, which CI and cloud agents run, takes a fifth to a third less time. The typed half of `effect/boundary` no longer works out the types of whole stories: in tests it reads the parameters with a written type and the helpers that are called by their own name. The boundary and service parameter rules no longer read `nonEffectFolders`.
